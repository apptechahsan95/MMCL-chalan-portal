import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { createSessionToken, getSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.userId) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  if (!name) return NextResponse.json({ error: "Enter your name." }, { status: 400 });
  if (newPassword && newPassword.length < 8) return NextResponse.json({ error: "New password must have at least 8 characters." }, { status: 400 });

  const { data: account, error: loadError } = await getSupabaseAdmin().from("users").select("id, member_id, name, role, password_hash, active").eq("id", session.userId).maybeSingle();
  if (loadError) return NextResponse.json({ error: "Could not load your account." }, { status: 503 });
  if (!account || account.active === false) return NextResponse.json({ error: "This account is unavailable." }, { status: 401 });
  if (newPassword && (!currentPassword || !(await bcrypt.compare(currentPassword, account.password_hash)))) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
  }

  const changes: { name: string; password_hash?: string } = { name };
  if (newPassword) changes.password_hash = await bcrypt.hash(newPassword, 12);
  const { error: updateError } = await getSupabaseAdmin().from("users").update(changes).eq("id", account.id);
  if (updateError) return NextResponse.json({ error: "Could not update your profile." }, { status: 503 });

  const token = await createSessionToken({ userId: account.id, memberId: account.member_id, name, role: account.role });
  const response = NextResponse.json({ user: { memberId: account.member_id, name, role: account.role } });
  response.cookies.set(SESSION_COOKIE_NAME, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 });
  return response;
}
