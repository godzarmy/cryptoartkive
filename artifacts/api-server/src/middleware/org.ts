import type { Request, Response, NextFunction } from "express";
import { db } from "@workspace/db";
import { organizationsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import type { Organization } from "@workspace/db/schema";
import type { UserTokenPayload } from "../lib/jwt";

declare global {
  namespace Express {
    interface Request {
      org?: Organization;
      jwtUser?: UserTokenPayload;
    }
  }
}

export async function resolveOrg(req: Request, res: Response, next: NextFunction): Promise<void> {
  const slug = req.headers["x-org-slug"] as string | undefined;
  if (!slug) {
    next();
    return;
  }
  try {
    const [org] = await db
      .select()
      .from(organizationsTable)
      .where(eq(organizationsTable.slug, slug))
      .limit(1);
    if (!org) {
      res.status(404).json({ error: "Organization not found" });
      return;
    }
    req.org = org;
    next();
  } catch (err) {
    next(err);
  }
}
