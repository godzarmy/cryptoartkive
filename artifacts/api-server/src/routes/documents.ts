import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { documentsTable, organizationsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { createHash } from "crypto";
import { logger } from "../lib/logger";
import { verifyUserToken } from "../lib/jwt";

const router = Router();

const DOCUMENT_REGISTRY_ADDRESS = process.env["DOCUMENT_REGISTRY_ADDRESS"] as `0x${string}` | undefined;
const DEPLOYER_PRIVATE_KEY = process.env["DEPLOYER_PRIVATE_KEY"];

const REGISTRY_ABI = [
  {
    inputs: [
      { internalType: "bytes32", name: "sha256Hash", type: "bytes32" },
      { internalType: "string",  name: "ipfsCID",     type: "string"  },
      { internalType: "string",  name: "documentType",type: "string"  },
      { internalType: "string",  name: "orgSlug",     type: "string"  },
      { internalType: "string",  name: "title",       type: "string"  },
    ],
    name: "registerDocument",
    outputs: [{ internalType: "uint256", name: "docId", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "docId", type: "uint256" }],
    name: "getDocument",
    outputs: [
      {
        components: [
          { internalType: "uint256",  name: "id",           type: "uint256"  },
          { internalType: "bytes32",  name: "sha256Hash",   type: "bytes32"  },
          { internalType: "string",   name: "ipfsCID",      type: "string"   },
          { internalType: "string",   name: "documentType", type: "string"   },
          { internalType: "string",   name: "orgSlug",      type: "string"   },
          { internalType: "string",   name: "title",        type: "string"   },
          { internalType: "address",  name: "registeredBy", type: "address"  },
          { internalType: "uint256",  name: "registeredAt", type: "uint256"  },
        ],
        internalType: "struct DocumentRegistry.Document",
        name: "",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "totalDocuments",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

async function pinFileToPinata(data: Buffer, filename: string): Promise<string | null> {
  const isValidAsciiToken = (s: string) => /^[\x21-\x7E]+$/.test(s);
  const rawJwt = process.env["PINATA_JWT"]?.replace(/\s+/g, "");
  const jwt = rawJwt && isValidAsciiToken(rawJwt) ? rawJwt : null;
  const apiKey = process.env["PINATA_API_KEY"]?.replace(/\s+/g, "");
  const secretKey = process.env["PINATA_SECRET_API_KEY"]?.replace(/\s+/g, "");

  const authHeaders: Record<string, string> = jwt
    ? { Authorization: `Bearer ${jwt}` }
    : apiKey && secretKey
    ? { pinata_api_key: apiKey, pinata_secret_api_key: secretKey }
    : {};

  if (!jwt && (!apiKey || !secretKey)) return null;

  const { default: fetch } = await import("node-fetch");
  const FormData = (await import("form-data")).default;
  const form = new FormData();
  form.append("file", data, filename);

  const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
    method: "POST",
    headers: { ...authHeaders, ...form.getHeaders() },
    body: form,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    logger.warn({ status: res.status, body: body.substring(0, 200) }, "Pinata file pin failed");
    return null;
  }
  const json = (await res.json()) as { IpfsHash: string };
  return json.IpfsHash;
}

async function registerOnChain(
  sha256HexHash: string,
  ipfsCid: string,
  documentType: string,
  orgSlug: string,
  title: string
): Promise<{ txHash: string; onChainDocId: number } | null> {
  if (!DOCUMENT_REGISTRY_ADDRESS || !DEPLOYER_PRIVATE_KEY) return null;

  const cleanKey = (raw: string) => {
    const k = raw.trim().replace(/^0x/i, "");
    return k.length >= 64 ? (`0x${k.substring(0, 64)}` as `0x${string}`) : null;
  };
  const privateKey = cleanKey(DEPLOYER_PRIVATE_KEY);
  if (!privateKey) return null;

  try {
    const { createWalletClient, createPublicClient, http } = await import("viem");
    const { privateKeyToAccount } = await import("viem/accounts");
    const { polygonAmoy } = await import("viem/chains");

    const account = privateKeyToAccount(privateKey);
    const chain = polygonAmoy;
    const rpcUrl = process.env["POLYGON_AMOY_RPC_URL"] || "https://rpc-amoy.polygon.technology/";

    const walletClient = createWalletClient({ account, chain, transport: http(rpcUrl) });
    const publicClient = createPublicClient({ chain, transport: http(rpcUrl) });

    // sha256HexHash comes as 64-char hex — convert to bytes32
    const sha256Bytes32 = `0x${sha256HexHash}` as `0x${string}`;

    const txHash = await walletClient.writeContract({
      address: DOCUMENT_REGISTRY_ADDRESS,
      abi: REGISTRY_ABI,
      functionName: "registerDocument",
      args: [sha256Bytes32, ipfsCid, documentType, orgSlug, title],
    });

    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });

    let onChainDocId = 0;
    // Parse the docId from the DocumentRegistered event (topic[1] is docId)
    if (receipt.logs.length > 0) {
      const docIdLog = receipt.logs.find((l) => l.topics.length >= 2);
      if (docIdLog && docIdLog.topics[1]) {
        onChainDocId = parseInt(docIdLog.topics[1], 16);
      }
    }

    return { txHash, onChainDocId };
  } catch (err) {
    logger.error({ err }, "On-chain document registration failed");
    return null;
  }
}

async function requireCurator(req: Request, res: Response, next: () => void) {
  const orgSlug = req.headers["x-org-slug"] as string | undefined;
  if (!orgSlug) {
    res.status(401).json({ error: "x-org-slug header required" });
    return;
  }

  // 1. Accept legacy curator key
  const curatorKey = req.headers["x-curator-key"] as string | undefined;
  if (curatorKey) {
    next();
    return;
  }

  // 2. Accept JWT token with curator/admin role for this org
  const authHeader = req.headers["authorization"] as string | undefined;
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    try {
      const payload = verifyUserToken(token);
      if (payload && payload.orgSlug === orgSlug &&
          (payload.role === "curator" || payload.role === "admin")) {
        next();
        return;
      }
    } catch {
      // invalid token — fall through to 401
    }
  }

  res.status(401).json({ error: "Curator or admin access required" });
}

// POST /api/documents
// Accepts: multipart/form-data with fields: file (PDF), title, documentType, orgSlug
router.post(
  "/documents",
  requireCurator,
  async (req: Request, res: Response): Promise<void> => {
    const orgSlug = req.headers["x-org-slug"] as string;

    const [org] = await db
      .select()
      .from(organizationsTable)
      .where(eq(organizationsTable.slug, orgSlug));

    if (!org) {
      res.status(404).json({ error: "Organisation not found" });
      return;
    }

    // Parse JSON body (file content comes as base64 in body)
    const UploadBody = z.object({
      title: z.string().min(1).max(255),
      documentType: z.enum(["loan-agreement", "certificate", "appraisal", "provenance-report", "condition-report", "other"]),
      fileBase64: z.string().min(1),
      filename: z.string().min(1).max(255),
      mimeType: z.string().default("application/pdf"),
    });

    const parsed = UploadBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
      return;
    }

    const { title, documentType, fileBase64, filename, mimeType } = parsed.data;

    let fileBuffer: Buffer;
    try {
      fileBuffer = Buffer.from(fileBase64, "base64");
    } catch {
      res.status(400).json({ error: "Invalid base64 file content" });
      return;
    }

    if (fileBuffer.length > 50 * 1024 * 1024) {
      res.status(413).json({ error: "File too large (max 50 MB)" });
      return;
    }

    const sha256Hash = createHash("sha256").update(fileBuffer).digest("hex");

    const existingDoc = await db
      .select()
      .from(documentsTable)
      .where(eq(documentsTable.sha256Hash, sha256Hash))
      .limit(1);

    if (existingDoc.length > 0) {
      res.status(409).json({ error: "This exact file has already been registered", existing: existingDoc[0] });
      return;
    }

    const ipfsCid = await pinFileToPinata(fileBuffer, filename);

    const onChainResult = ipfsCid
      ? await registerOnChain(sha256Hash, ipfsCid, documentType, orgSlug, title)
      : null;

    const [doc] = await db
      .insert(documentsTable)
      .values({
        orgId: org.id,
        title,
        documentType,
        ipfsCid: ipfsCid ?? null,
        sha256Hash,
        txHash: onChainResult?.txHash ?? null,
        onChainDocId: onChainResult?.onChainDocId ?? null,
        fileSize: fileBuffer.length,
        mimeType,
        uploadedBy: null,
      })
      .returning();

    logger.info({ docId: doc!.id, sha256Hash, ipfsCid, onChain: !!onChainResult }, "Document registered");

    res.status(201).json({ document: doc, onChain: !!onChainResult });
  }
);

// GET /api/documents
router.get("/documents", async (req: Request, res: Response): Promise<void> => {
  const orgSlug = req.headers["x-org-slug"] as string | undefined;
  if (!orgSlug) {
    res.status(400).json({ error: "x-org-slug header required" });
    return;
  }

  const [org] = await db
    .select()
    .from(organizationsTable)
    .where(eq(organizationsTable.slug, orgSlug));

  if (!org) {
    res.status(404).json({ error: "Organisation not found" });
    return;
  }

  const docs = await db
    .select()
    .from(documentsTable)
    .where(eq(documentsTable.orgId, org.id))
    .orderBy(desc(documentsTable.createdAt));

  res.json({ documents: docs });
});

// GET /api/documents/:id
router.get("/documents/:id", async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(String(req.params.id ?? "0"));
  if (!id) {
    res.status(400).json({ error: "Invalid document ID" });
    return;
  }

  const [doc] = await db
    .select()
    .from(documentsTable)
    .where(eq(documentsTable.id, id));

  if (!doc) {
    res.status(404).json({ error: "Document not found" });
    return;
  }

  res.json({ document: doc });
});

export default router;
