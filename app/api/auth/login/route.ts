import { NextRequest, NextResponse } from "next/server";
import { getConfig } from "@/lib/config";

export async function GET(req: NextRequest) {
  const { apiKey } = getConfig();
  const origin = req.nextUrl.origin;
  const url = new URL("https://trello.com/1/authorize");
  url.search = new URLSearchParams({
    key: apiKey,
    name: "BB97 Gantt",
    scope: "read",
    expiration: "30days",
    response_type: "token",
    callback_method: "fragment",
    return_url: `${origin}/auth/callback`,
  }).toString();
  return NextResponse.redirect(url);
}
