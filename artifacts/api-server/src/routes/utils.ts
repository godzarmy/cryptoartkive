import type { Response } from "express";

const MAX_IMAGE_BASE64_BYTES = 12 * 1024 * 1024;

export function parseIntParam(raw: string | undefined, res: Response): number | null {
  const n = parseInt(raw ?? "", 10);
  if (!Number.isInteger(n) || n <= 0) {
    res.status(400).json({ error: "Invalid ID parameter" });
    return null;
  }
  return n;
}

export function validateImageBase64(value: string | undefined, res: Response): boolean {
  if (value && value.length > MAX_IMAGE_BASE64_BYTES) {
    res.status(413).json({ error: "Image payload too large (max 9 MB base64)" });
    return false;
  }
  return true;
}

type ZodIssue = { path: unknown[]; message: string };

function isZodError(err: unknown): err is { issues: ZodIssue[] } {
  return (
    err != null &&
    typeof err === "object" &&
    "issues" in err &&
    Array.isArray((err as { issues: unknown }).issues)
  );
}

function isUniqueConstraintError(err: unknown): boolean {
  if (err == null || typeof err !== "object") return false;
  const e = err as Record<string, unknown>;
  const cause = e["cause"];
  if (cause != null && typeof cause === "object") {
    const pgCode = (cause as Record<string, unknown>)["code"];
    if (pgCode === "23505") return true;
  }
  const msg = typeof e["message"] === "string" ? e["message"] : "";
  return msg.includes("23505") || msg.includes("unique constraint") || msg.includes("unique_violation");
}

export function handleRouteError(
  err: unknown,
  res: Response,
  log: { error: (obj: object, msg: string) => void },
  context: string
) {
  if (isZodError(err)) {
    return res.status(400).json({
      error: "Validation error",
      issues: err.issues.map((i) => ({ path: i.path, message: i.message })),
    });
  }
  if (isUniqueConstraintError(err)) {
    return res.status(409).json({ error: "An artifact with this inventory number already exists." });
  }
  log.error({ err }, context);
  return res.status(500).json({ error: "Internal server error" });
}
