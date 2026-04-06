import jwt from "jsonwebtoken";

export interface UserTokenPayload {
  userId: number;
  orgId: number;
  orgSlug: string;
  name: string;
  email: string;
  role: string;
  mustChangePassword: boolean;
}

const SECRET = () => {
  const s = process.env["JWT_SECRET"];
  if (!s) throw new Error("JWT_SECRET env var not set");
  return s;
};

export function signUserToken(payload: UserTokenPayload, expiresIn = "30d"): string {
  return jwt.sign(payload, SECRET(), { expiresIn } as jwt.SignOptions);
}

export function verifyUserToken(token: string): UserTokenPayload | null {
  try {
    return jwt.verify(token, SECRET()) as UserTokenPayload;
  } catch {
    return null;
  }
}
