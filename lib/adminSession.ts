import "server-only";
import { cookies } from "next/headers";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const cookieName = "admin_auth";
const lifetime = 60 * 60 * 24;

function signature(payload: string): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Admin session secret is not configured");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export async function createAdminSession() {
  const payload = `${Math.floor(Date.now() / 1000) + lifetime}.${randomBytes(24).toString("base64url")}`;
  const token = `${payload}.${signature(payload)}`;
  (await cookies()).set(cookieName, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
    path: "/", maxAge: lifetime,
  });
}

export async function isAdminSession(): Promise<boolean> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || token.length > 200) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || !/^\d+$/.test(parts[0]) || !/^[\w-]{32}$/.test(parts[1]) || !/^[\w-]{43}$/.test(parts[2])) return false;
  const expires = Number(parts[0]);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expires) || expires <= now || expires > now + lifetime) return false;
  try {
    const expected = Buffer.from(signature(parts.slice(0, 2).join(".")));
    const supplied = Buffer.from(parts[2]);
    return expected.length === supplied.length && timingSafeEqual(expected, supplied);
  } catch {
    return false;
  }
}
