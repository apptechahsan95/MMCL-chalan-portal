import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const memberId = typeof body?.memberId === "string" ? body.memberId.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!memberId || !password) return NextResponse.json({ error: "Enter your member ID and password." }, { status: 400 });

  const { data: user, error } = await getSupabaseAdmin().from("users").select("id, member_id, name, role, password_hash, active").eq("member_id", memberId).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not connect to the account database." }, { status: 503 });
  if (!user || user.active === false || !(await bcrypt.compare(password, user.password_hash))) {
    return NextResponse.json({ error: "Member ID or password is incorrect." }, { status: 401 });
  }

  const token = await createSessionToken({ userId: user.id, memberId: user.member_id, name: user.name, role: user.role });
  const response = NextResponse.json({ user: { memberId: user.member_id, name: user.name, role: user.role } });
  response.cookies.set(SESSION_COOKIE_NAME, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 });
  return response;
}
