import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "bre_session";

export type UserRole = "ADMIN" | "MANAGER" | "CUSTOMER";

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET || "bre-mirpur-2026-fallback-secret-key";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: { userId: string; role: UserRole }): Promise<string> {
  return new SignJWT({ userId: payload.userId, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<{ userId: string; role: UserRole } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.userId || !payload.role) return null;
    return {
      userId: String(payload.userId),
      role: String(payload.role) as UserRole,
    };
  } catch {
    return null;
  }
}
