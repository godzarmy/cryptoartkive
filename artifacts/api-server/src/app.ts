import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { rateLimit } from "express-rate-limit";
import { existsSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import router from "./routes";
import { logger } from "./lib/logger";
import { resolveOrg } from "./middleware/org";

const _dirname = path.dirname(fileURLToPath(import.meta.url));

const app: Express = express();

app.set("trust proxy", 1);
app.disable("etag");

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

const allowedOrigins = (process.env["ALLOWED_ORIGINS"] ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const isProduction = process.env["NODE_ENV"] === "production";

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const isReplitOrigin =
        /\.replit\.dev(:\d+)?$/.test(origin) ||
        /\.replit\.app(:\d+)?$/.test(origin);
      if (isProduction) {
        const isAllowed =
          isReplitOrigin ||
          (allowedOrigins.length > 0 && allowedOrigins.some((o) => origin === o));
        return cb(isAllowed ? null : new Error("CORS: origin not allowed"), isAllowed);
      }
      if (allowedOrigins.length === 0) return cb(null, true);
      // In dev, allow any localhost origin (port assigned dynamically by Vite)
      const isLocalhost = /^http:\/\/localhost(:\d+)?$/.test(origin);
      const isAllowed =
        allowedOrigins.some((o) => origin === o) ||
        isReplitOrigin ||
        isLocalhost;
      cb(isAllowed ? null : new Error("CORS: origin not allowed"), isAllowed);
    },
    credentials: true,
  }),
);

const globalLimiter = rateLimit({
  windowMs: 60_000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please slow down." },
});

const writeLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Write rate limit exceeded." },
});

const ingestLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Ingestion rate limit exceeded." },
});

app.use(globalLimiter);

// Resolve org context from X-Org-Slug header on all API routes
app.use("/api", resolveOrg);

// For the Stripe webhook routes, use express.raw() so the body is the raw Buffer
// that Stripe signature verification requires. All other routes use express.json().
app.use("/api/fundraisers/stripe-webhook", express.raw({ type: "application/json" }));
app.use("/api/muse/stripe-webhook", express.raw({ type: "application/json" }));

app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));

const CURATOR_API_KEY = process.env["CURATOR_API_KEY"];

function requireApiKey(req: Request, res: Response, next: NextFunction) {
  // Prefer x-curator-key; fall back to Authorization Bearer.
  // Explicitly reject empty strings so a blank header doesn't suppress the fallback.
  const xKey = req.headers["x-curator-key"];
  const provided = (typeof xKey === "string" && xKey.length > 0)
    ? xKey
    : req.headers["authorization"]?.replace(/^Bearer\s+/i, "");

  // Per-org auth: if an org is resolved, validate against its curatorKey
  if (req.org) {
    if (!provided) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    if (provided !== req.org.curatorKey) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    return next();
  }

  // Fallback: global key for requests without X-Org-Slug header
  if (!CURATOR_API_KEY) {
    return res.status(503).json({ error: "Authentication not configured" });
  }
  if (provided !== CURATOR_API_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  return next();
}

function applyWriteGuards(path: string) {
  app.use(`/api${path}`, (req, _res, next) => {
    if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
      return next();
    }
    writeLimiter(req, _res, next);
  });
  app.use(`/api${path}`, (req, _res, next) => {
    if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
      return next();
    }
    requireApiKey(req, _res, next);
  });
}

applyWriteGuards("/artifacts");
applyWriteGuards("/loans");

// MUSE routes access control:
//   Public (no auth needed):
//     GET /muse/config          - exchange rate and token sale address
//     POST /muse/stripe-checkout - create a Stripe session for buying MUSE
//     POST /muse/stripe-webhook  - Stripe webhook (verified by signature)
//   Curator auth required:
//     POST /muse/airdrop         - airdrop MUSE to multiple wallets
app.use("/api/muse", (req: Request, res: Response, next: NextFunction) => {
  if ((req.method === "GET" || req.method === "HEAD") && req.path === "/config") return next();
  if (req.method === "OPTIONS") return next();
  if (req.method === "POST") {
    if (req.path === "/stripe-checkout") return next();
    if (req.path === "/stripe-webhook") return next();
  }
  // Everything else (e.g. airdrop) requires curator auth + write rate limit
  writeLimiter(req, res, (err?: unknown) => {
    if (err) { next(err); return; }
    requireApiKey(req, res, next);
  });
});

// Fundraiser access control:
//   Public (no auth needed):
//     GET /fundraisers       - list active campaigns
//     GET /fundraisers/:id   - campaign detail
//     POST /fundraisers/:id/record-crypto-purchase
//     POST /fundraisers/:id/stripe-checkout
//     POST /fundraisers/stripe-webhook
//   Curator auth required:
//     GET /fundraisers/:id/purchases     - lists buyer PII (wallet/email)
//     POST /fundraisers                  - create campaign
//     POST /fundraisers/:id/register-onchain
//     PATCH /fundraisers/:id
app.use("/api/fundraisers", (req: Request, res: Response, next: NextFunction) => {
  // Public GET routes: list and detail (no purchases). Strip trailing slashes before matching.
  const normPath = req.path.replace(/\/+$/, "");
  if ((req.method === "GET" || req.method === "HEAD") && !normPath.endsWith("/purchases")) return next();
  if (req.method === "OPTIONS") return next();

  // Public POST routes (buyers, no curator key needed)
  if (req.method === "POST") {
    if (req.path === "/stripe-webhook") return next();
    if (req.path.endsWith("/record-crypto-purchase")) return next();
    if (req.path.endsWith("/record-token-purchase")) return next();
    if (req.path.endsWith("/stripe-checkout")) return next();
  }

  // Everything else requires curator auth + write rate limit
  const isReadOnly = req.method === "GET" || req.method === "HEAD";
  if (isReadOnly) {
    requireApiKey(req, res, next);
  } else {
    writeLimiter(req, res, (err?: unknown) => {
      if (err) { next(err); return; }
      requireApiKey(req, res, next);
    });
  }
});

app.use("/api/artifacts/ingest", (req, _res, next) => {
  if (req.method === "POST") { ingestLimiter(req, _res, next); return; }
  next();
});

app.use("/api", router);

// In production: serve the built React frontend and handle SPA routing
const frontendDir = path.resolve(_dirname, "../../museum-archive/dist/public");
if (process.env["NODE_ENV"] === "production" && existsSync(frontendDir)) {
  app.use(express.static(frontendDir, { maxAge: "1d" }));
  app.use((_req, res) => {
    res.sendFile(path.join(frontendDir, "index.html"));
  });
}

app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const isZodLike = err != null && typeof err === "object" && Array.isArray((err as { issues?: unknown }).issues);
  if (isZodLike) {
    return res.status(400).json({ error: "Validation error" });
  }
  logger.error({ err, url: req.url }, "Unhandled error");
  return res.status(500).json({ error: "Internal server error" });
});

export default app;
