import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { organizationsTable, orgUsersTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { signUserToken, verifyUserToken } from "../lib/jwt";
import { sendEmail, buildWelcomeEmail } from "../lib/email";
import { logger } from "../lib/logger";

const router = Router();

function generateTempPassword(length = 14): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  const bytes = crypto.randomBytes(length);
  return Array.from(bytes).map((b) => chars[b % chars.length]).join("");
}

function generateCuratorKey(): string {
  return crypto.randomBytes(32).toString("hex");
}

function requireJwt(req: Request, res: Response, next: () => void) {
  const authHeader = req.headers["authorization"];
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = authHeader.slice(7);
  const payload = verifyUserToken(token);
  if (!payload) {
    res.status(401).json({ error: "Invalid or expired session" });
    return;
  }
  req.jwtUser = payload;
  next();
}

const OnboardBody = z.object({
  orgName: z.string().min(2).max(128),
  orgSlug: z.string().min(2).max(64).regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, hyphens"),
  logoUrl: z.string().url().optional().nullable(),
  contactName: z.string().min(1).max(128),
  contactEmail: z.string().email(),
});

router.post("/onboard", async (req: Request, res: Response): Promise<void> => {
  const parsed = OnboardBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
    return;
  }
  const { orgName, orgSlug, logoUrl, contactName, contactEmail } = parsed.data;

  const existingOrg = await db
    .select({ id: organizationsTable.id })
    .from(organizationsTable)
    .where(eq(organizationsTable.slug, orgSlug))
    .limit(1);
  if (existingOrg.length > 0) {
    res.status(409).json({ error: "An organisation with that URL slug already exists. Please choose a different one." });
    return;
  }

  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 12);
  const curatorKey = generateCuratorKey();

  try {
    const [org] = await db
      .insert(organizationsTable)
      .values({ slug: orgSlug, name: orgName, logoUrl: logoUrl ?? null, curatorKey })
      .returning();

    const [user] = await db
      .insert(orgUsersTable)
      .values({
        orgId: org.id,
        name: contactName,
        email: contactEmail,
        passwordHash,
        role: "admin",
        mustChangePassword: true,
      })
      .returning({ id: orgUsersTable.id, name: orgUsersTable.name, email: orgUsersTable.email, role: orgUsersTable.role, mustChangePassword: orgUsersTable.mustChangePassword });

    const appUrl = process.env["APP_URL"] ?? "https://cryptoartkive.replit.app";
    const emailPayload = buildWelcomeEmail({ orgName, orgSlug, contactName, email: contactEmail, tempPassword, appUrl });
    const emailSent = await sendEmail(emailPayload);

    const token = signUserToken({
      userId: user.id,
      orgId: org.id,
      orgSlug: org.slug,
      name: user.name,
      email: user.email,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    });

    res.status(201).json({
      org: { id: org.id, slug: org.slug, name: org.name, logoUrl: org.logoUrl },
      user: { id: user.id, name: user.name, email: user.email, role: user.role, mustChangePassword: user.mustChangePassword },
      token,
      emailSent,
      tempPassword: emailSent ? undefined : tempPassword,
    });
  } catch (err: unknown) {
    const code = (err as { code?: string }).code;
    if (code === "23505") {
      res.status(409).json({ error: "An organisation or user with those details already exists." });
      return;
    }
    logger.error({ err }, "Onboard failed");
    res.status(500).json({ error: "Failed to create organisation" });
  }
});

const LoginBody = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post("/auth/user-login", async (req: Request, res: Response): Promise<void> => {
  const orgSlug = req.headers["x-org-slug"] as string | undefined;
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Email and password required" });
    return;
  }
  const { email, password } = parsed.data;

  try {
    let query = db
      .select({
        user: orgUsersTable,
        org: { id: organizationsTable.id, slug: organizationsTable.slug, name: organizationsTable.name, logoUrl: organizationsTable.logoUrl },
      })
      .from(orgUsersTable)
      .innerJoin(organizationsTable, eq(orgUsersTable.orgId, organizationsTable.id))
      .where(
        orgSlug
          ? and(eq(orgUsersTable.email, email.toLowerCase()), eq(organizationsTable.slug, orgSlug))
          : eq(orgUsersTable.email, email.toLowerCase()),
      )
      .limit(1);

    const [row] = await query;
    if (!row) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const valid = await bcrypt.compare(password, row.user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const token = signUserToken({
      userId: row.user.id,
      orgId: row.org.id,
      orgSlug: row.org.slug,
      name: row.user.name,
      email: row.user.email,
      role: row.user.role,
      mustChangePassword: row.user.mustChangePassword,
    });

    res.json({
      token,
      user: {
        id: row.user.id,
        name: row.user.name,
        email: row.user.email,
        role: row.user.role,
        mustChangePassword: row.user.mustChangePassword,
      },
      org: row.org,
    });
  } catch (err) {
    logger.error({ err }, "User login failed");
    res.status(500).json({ error: "Login failed" });
  }
});

const ChangePasswordBody = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

router.post("/auth/change-password", requireJwt, async (req: Request, res: Response): Promise<void> => {
  const parsed = ChangePasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "New password must be at least 8 characters" });
    return;
  }
  const { currentPassword, newPassword } = parsed.data;
  const jwtUser = req.jwtUser!;

  try {
    const [user] = await db
      .select()
      .from(orgUsersTable)
      .where(eq(orgUsersTable.id, jwtUser.userId))
      .limit(1);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Current password is incorrect" });
      return;
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await db
      .update(orgUsersTable)
      .set({ passwordHash: newHash, mustChangePassword: false, updatedAt: new Date() })
      .where(eq(orgUsersTable.id, jwtUser.userId));

    const newToken = signUserToken({
      userId: jwtUser.userId,
      orgId: jwtUser.orgId,
      orgSlug: jwtUser.orgSlug,
      name: jwtUser.name,
      email: jwtUser.email,
      role: jwtUser.role,
      mustChangePassword: false,
    });

    res.json({ success: true, token: newToken });
  } catch (err) {
    logger.error({ err }, "Change password failed");
    res.status(500).json({ error: "Failed to change password" });
  }
});

router.get("/account", requireJwt, async (req: Request, res: Response): Promise<void> => {
  const jwtUser = req.jwtUser!;
  try {
    const [row] = await db
      .select({
        user: {
          id: orgUsersTable.id,
          name: orgUsersTable.name,
          email: orgUsersTable.email,
          role: orgUsersTable.role,
          mustChangePassword: orgUsersTable.mustChangePassword,
          createdAt: orgUsersTable.createdAt,
        },
        org: {
          id: organizationsTable.id,
          slug: organizationsTable.slug,
          name: organizationsTable.name,
          logoUrl: organizationsTable.logoUrl,
          createdAt: organizationsTable.createdAt,
        },
      })
      .from(orgUsersTable)
      .innerJoin(organizationsTable, eq(orgUsersTable.orgId, organizationsTable.id))
      .where(eq(orgUsersTable.id, jwtUser.userId))
      .limit(1);

    if (!row) {
      res.status(404).json({ error: "Account not found" });
      return;
    }

    const teamMembers = await db
      .select({
        id: orgUsersTable.id,
        name: orgUsersTable.name,
        email: orgUsersTable.email,
        role: orgUsersTable.role,
        createdAt: orgUsersTable.createdAt,
      })
      .from(orgUsersTable)
      .where(eq(orgUsersTable.orgId, row.org.id));

    res.json({ user: row.user, org: row.org, teamMembers });
  } catch (err) {
    logger.error({ err }, "Get account failed");
    res.status(500).json({ error: "Failed to load account" });
  }
});

const UpdateAccountBody = z.object({
  name: z.string().min(1).max(128).optional(),
});

router.put("/account", requireJwt, async (req: Request, res: Response): Promise<void> => {
  const parsed = UpdateAccountBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const jwtUser = req.jwtUser!;
  try {
    const updates: Partial<{ name: string; updatedAt: Date }> = { updatedAt: new Date() };
    if (parsed.data.name) updates.name = parsed.data.name;

    const [updated] = await db
      .update(orgUsersTable)
      .set(updates)
      .where(eq(orgUsersTable.id, jwtUser.userId))
      .returning({
        id: orgUsersTable.id,
        name: orgUsersTable.name,
        email: orgUsersTable.email,
        role: orgUsersTable.role,
        mustChangePassword: orgUsersTable.mustChangePassword,
      });

    if (!updated) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const newToken = signUserToken({ ...jwtUser, name: updated.name });
    res.json({ user: updated, token: newToken });
  } catch (err) {
    logger.error({ err }, "Update account failed");
    res.status(500).json({ error: "Failed to update account" });
  }
});

const InviteBody = z.object({
  name: z.string().min(1).max(128),
  email: z.string().email(),
  role: z.enum(["curator", "admin"]).default("curator"),
});

router.post("/account/invite", requireJwt, async (req: Request, res: Response): Promise<void> => {
  const jwtUser = req.jwtUser!;
  if (jwtUser.role !== "admin") {
    res.status(403).json({ error: "Only admins can invite team members" });
    return;
  }
  const parsed = InviteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Name and valid email required" });
    return;
  }
  const { name, email, role } = parsed.data;

  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 12);

  try {
    const [org] = await db
      .select({ id: organizationsTable.id, name: organizationsTable.name, slug: organizationsTable.slug })
      .from(organizationsTable)
      .where(eq(organizationsTable.id, jwtUser.orgId))
      .limit(1);
    if (!org) {
      res.status(404).json({ error: "Organisation not found" });
      return;
    }

    const [user] = await db
      .insert(orgUsersTable)
      .values({ orgId: jwtUser.orgId, name, email: email.toLowerCase(), passwordHash, role, mustChangePassword: true })
      .returning({ id: orgUsersTable.id, name: orgUsersTable.name, email: orgUsersTable.email, role: orgUsersTable.role });

    const appUrl = process.env["APP_URL"] ?? "https://cryptoartkive.replit.app";
    const emailPayload = buildWelcomeEmail({ orgName: org.name, orgSlug: org.slug, contactName: name, email, tempPassword, appUrl });
    const emailSent = await sendEmail(emailPayload);

    res.status(201).json({
      user,
      emailSent,
      tempPassword: emailSent ? undefined : tempPassword,
    });
  } catch (err: unknown) {
    const code = (err as { code?: string }).code;
    if (code === "23505") {
      res.status(409).json({ error: "A user with that email already exists in this organisation" });
      return;
    }
    logger.error({ err }, "Invite failed");
    res.status(500).json({ error: "Failed to invite team member" });
  }
});

const UpdateOrgBody = z.object({
  name: z.string().min(2).max(128).optional(),
  logoUrl: z.string().url().nullable().optional(),
});

router.put("/orgs/:slug/settings", requireJwt, async (req: Request, res: Response): Promise<void> => {
  const jwtUser = req.jwtUser!;
  const { slug } = req.params as { slug: string };

  if (jwtUser.orgSlug !== slug) {
    res.status(403).json({ error: "You can only update your own organisation" });
    return;
  }
  if (jwtUser.role !== "admin") {
    res.status(403).json({ error: "Only admins can update organisation settings" });
    return;
  }

  const parsed = UpdateOrgBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation failed" });
    return;
  }

  try {
    const updates: Partial<{ name: string; logoUrl: string | null }> = {};
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.logoUrl !== undefined) updates.logoUrl = parsed.data.logoUrl;

    const [updated] = await db
      .update(organizationsTable)
      .set(updates)
      .where(eq(organizationsTable.slug, slug))
      .returning({ id: organizationsTable.id, slug: organizationsTable.slug, name: organizationsTable.name, logoUrl: organizationsTable.logoUrl });

    if (!updated) {
      res.status(404).json({ error: "Organisation not found" });
      return;
    }
    res.json(updated);
  } catch (err) {
    logger.error({ err }, "Update org settings failed");
    res.status(500).json({ error: "Failed to update organisation" });
  }
});

export default router;
