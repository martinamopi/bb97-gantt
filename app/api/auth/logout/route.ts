import { NextRequest, NextResponse } from "next/server";
import { getConfig } from "@/lib/config";
import { COOKIE_NAME, readSession } from "@/lib/session";

export async function POST(req: NextRequest) {
  const session = await readSession();
  if (session) {
    // Révoque le token côté Trello (best effort)
    const { apiKey } = getConfig();
    const qs = new URLSearchParams({ key: apiKey, token: session.token });
    await fetch(`https://api.trello.com/1/tokens/${session.token}?${qs}`, {
      method: "DELETE",
    }).catch(() => undefined);
  }
  const res = NextResponse.redirect(new URL("/login", req.nextUrl.origin), 303);
  res.cookies.delete(COOKIE_NAME);
  return res;
}
