import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { departments } from "@/lib/departments";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getViolation } from "@/lib/violations";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  let query = getSupabaseAdmin().from("challans").select("*, users!challans_created_by_fkey(name, member_id)").order("created_at", { ascending: false });
  if (session.role !== "ADMIN") query = query.eq("created_by", session.userId);
  const url = new URL(request.url);
  const employeeName = url.searchParams.get("employeeName")?.trim();
  const member = url.searchParams.get("member")?.trim();
  const safeEmployeeName = employeeName?.replace(/[,%()_*]/g, " ").replace(/[\r\n]/g, " ").trim();
  if (safeEmployeeName) query = query.ilike("employee_name", `%${safeEmployeeName}%`);
  if (member && session.role === "ADMIN") query = query.eq("created_by", member);
  const { data, error } = await query.limit(200);
  if (error) return NextResponse.json({ error: "Could not load challans." }, { status: 503 });
  return NextResponse.json({ challans: data });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const employeeName = typeof body?.employeeName === "string" ? body.employeeName.trim() : "";
  const employeeId = typeof body?.employeeId === "string" ? body.employeeId.trim() : "";
  const department = typeof body?.department === "string" ? body.department.trim() : "";
  const location = typeof body?.location === "string" ? body.location.trim() : "";
  const incidentDate = typeof body?.incidentDate === "string" ? body.incidentDate : "";
  const incidentTime = typeof body?.incidentTime === "string" ? body.incidentTime : "";
  const violationId = typeof body?.violationId === "string" ? body.violationId : "";
  const violation = getViolation(violationId);
  const violationDetail = typeof body?.violationDetail === "string" ? body.violationDetail.trim() : "";
  const hseComments = typeof body?.hseComments === "string" ? body.hseComments.trim() : "";
  const supervisorName = typeof body?.supervisorName === "string" ? body.supervisorName.trim() : "";
  const areaIncharge = typeof body?.areaIncharge === "string" ? body.areaIncharge.trim() : "";
  const warningStage = Number(body?.warningStage);
  if (!employeeName || !employeeId || !(departments as readonly string[]).includes(department) || !incidentDate || !/^\d{2}:\d{2}$/.test(incidentTime) || !violation || !violationDetail || !hseComments || !supervisorName || !areaIncharge || ![1, 2, 3].includes(warningStage)) {
    return NextResponse.json({ error: "Please complete every required field and select a valid department and violation. Location is optional." }, { status: 400 });
  }
  const { data, error } = await getSupabaseAdmin().from("challans").insert({
    employee_name: employeeName, employee_id: employeeId, department, location,
    incident_date: incidentDate,
    incident_time: incidentTime,
    violation_id: violation.id, violation_type: violation.label,
    violation_detail: violationDetail,
    hse_comments: hseComments,
    warning_stage: warningStage, penalty_amount: warningStage === 2 ? violation.amount : 0,
    supervisor_name: supervisorName,
    area_incharge: areaIncharge,
    created_by: session.userId,
  }).select("*, users!challans_created_by_fkey(name, member_id)").single();
  if (error) return NextResponse.json({ error: "Could not save challan. Apply the supplied Supabase schema first." }, { status: 503 });
  return NextResponse.json({ challan: data }, { status: 201 });
}
