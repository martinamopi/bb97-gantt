import { NextRequest, NextResponse } from "next/server";
import { getConfig } from "@/lib/config";
import { COOKIE_NAME, SESSION_DAYS, sealSession } from "@/lib/session";
import { getMe, isBoardMember } from "@/lib/trello";

export async function POST(req: NextRequest) {
  // Protection CSRF : la requête doit venir de notre propre origine.
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) {
    return NextResponse.json({ error: "Origine refusée." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  if (!/^[A-Za-z0-9]{32,128}$/.test(token)) {
    return NextResponse.json({ error: "Token invalide." }, { status: 400 });
  }

  const { allowed } = getConfig();
  let me;
  try {
    me = await getMe(token);
  } catch {
    return NextResponse.json({ error: "Token Trello invalide ou expiré." }, { status: 401 });
  }

  if (allowed.length && !allowed.includes(me.username.toLowerCase())) {
    return NextResponse.json(
      { error: `Le compte Trello « ${me.username} » n'est pas autorisé.` },
      { status: 403 },
    );
  }

  let member = false;
  try {
    member = await isBoardMember(token, me.id);
  } catch {
    member = false;
  }
  if (!member) {
    return NextResponse.json(
      { error: `Le compte Trello « ${me.username} » n'est pas membre du tableau.` },
      { status: 403 },
    );
  }

  const sealed = await sealSession({
    token,
    memberId: me.id,
    username: me.username,
    fullName: me.fullName,
  });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, sealed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 3600,
  });
  return res;
}
