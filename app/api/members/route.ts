import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const { data, error } = await getSupabaseAdmin().from("users").select("id, member_id, name, role, active, created_at").eq("role", "MEMBER").eq("active", true).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Could not load members." }, { status: 503 });
  return NextResponse.json({ members: data });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const memberId = typeof body?.memberId === "string" ? body.memberId.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!memberId || !name || password.length < 8) return NextResponse.json({ error: "Member ID and name are required; password must have at least 8 characters." }, { status: 400 });
  const { data, error } = await getSupabaseAdmin().from("users").insert({ member_id: memberId, name, password_hash: await bcrypt.hash(password, 12), role: "MEMBER", active: true }).select("id, member_id, name, role, active, created_at").single();
  if (error) return NextResponse.json({ error: error.code === "23505" ? "That member ID is already in use." : "Could not create member." }, { status: 400 });
  return NextResponse.json({ member: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });

  const body = await request.json().catch(() => null);
  const memberId = typeof body?.memberId === "string" ? body.memberId.trim() : "";
  if (!memberId) return NextResponse.json({ error: "Select a member to remove." }, { status: 400 });

  const { data: member, error: memberError } = await getSupabaseAdmin()
    .from("users")
    .select("id, role, active")
    .eq("id", memberId)
    .eq("role", "MEMBER")
    .maybeSingle();
  if (memberError) return NextResponse.json({ error: "Could not load that member." }, { status: 503 });
  if (!member || member.active === false) return NextResponse.json({ error: "That member is already inactive." }, { status: 404 });

  const { error: updateError } = await getSupabaseAdmin().from("users").update({ active: false }).eq("id", member.id);
  if (updateError) return NextResponse.json({ error: "Could not remove that member." }, { status: 503 });
  return NextResponse.json({ ok: true });
}
