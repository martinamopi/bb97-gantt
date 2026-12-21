import { EncryptJWT, jwtDecrypt } from "jose";
import { cookies } from "next/headers";
import { getConfig } from "./config";

export const COOKIE_NAME = "bb97_session";
export const SESSION_DAYS = 30;

export type Session = {
  token: string;
  memberId: string;
  username: string;
  fullName: string;
};

async function keyFromSecret(secret: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return new Uint8Array(digest);
}

// Le token Trello est chiffré (JWE A256GCM) : il n'est jamais lisible côté navigateur.
export async function sealSession(s: Session): Promise<string> {
  const key = await keyFromSecret(getConfig().secret);
  return new EncryptJWT({ ...s })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .encrypt(key);
}

export async function readSession(): Promise<Session | null> {
  const raw = (await cookies()).get(COOKIE_NAME)?.value;
  if (!raw) return null;
  try {
    const key = await keyFromSecret(getConfig().secret);
    const { payload } = await jwtDecrypt(raw, key);
    if (typeof payload.token !== "string") return null;
    return payload as unknown as Session;
  } catch {
    return null;
  }
}
