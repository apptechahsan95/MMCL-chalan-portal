import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function seedAdmin() {
  const { getSupabaseAdmin } = await import("./supabase");
  const supabaseAdmin = getSupabaseAdmin();
  const adminMemberId = process.env.ADMIN_MEMBER_ID || "ADMIN01";
  const adminName = process.env.ADMIN_NAME || "System Admin";
  const adminPassword = process.env.ADMIN_PASSWORD || randomBytes(18).toString("base64url");

  const { data: existingAdmin, error: fetchError } = await supabaseAdmin
    .from("users")
    .select("id, member_id, role")
    .eq("member_id", adminMemberId)
    .maybeSingle();

  if (fetchError) {
    console.error("Error checking admin:", fetchError.message, fetchError.code ? `(${fetchError.code})` : "", fetchError.hint || "");
    process.exit(1);
  }

  if (existingAdmin) {
    if (process.env.ADMIN_PASSWORD) {
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      const { error: updateError } = await supabaseAdmin
        .from("users")
        .update({ name: adminName, password_hash: passwordHash })
        .eq("id", existingAdmin.id);
      if (updateError) {
        console.error("Failed to sync configured admin password:", updateError.message);
        process.exit(1);
      }
      console.log("Admin account found; configured password synced.");
    } else {
      console.log("Admin already exists:", existingAdmin.member_id);
    }
    return;
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const { data, error } = await supabaseAdmin
    .from("users")
    .insert({
      member_id: adminMemberId,
      name: adminName,
      password_hash: passwordHash,
      role: "ADMIN",
    })
    .select("id, member_id, name, role")
    .single();

  if (error) {
    console.error("Failed to seed admin:", error.message);
    process.exit(1);
  }

  console.log("Admin seeded successfully:", data);
  console.log("Login ID:", adminMemberId);
  if (!process.env.ADMIN_PASSWORD) console.log("One-time generated password (save it now):", adminPassword);
}

seedAdmin();
