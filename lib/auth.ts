import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "challan_session";

export interface SessionPayload {
  userId: string;
  memberId: string;
  name: string;
  role: "ADMIN" | "MEMBER";
}

function getJwtSecret(): Uint8Array {
  const configuredSecret = process.env.JWT_SECRET;
  if (!configuredSecret || configuredSecret.length < 32) {
    throw new Error("JWT_SECRET must be set to a random value with at least 32 characters.");
  }
  return new TextEncoder().encode(configuredSecret);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId === "string" &&
      typeof payload.memberId === "string" &&
      typeof payload.name === "string" &&
      (payload.role === "ADMIN" || payload.role === "MEMBER")
    ) {
      return {
        userId: payload.userId,
        memberId: payload.memberId,
        name: payload.name,
        role: payload.role,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return await verifySessionToken(token);
}