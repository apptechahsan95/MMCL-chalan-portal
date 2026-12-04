"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import ChallanDocument from "@/components/challan-document";
import { downloadChallanPdf, printChallanPdf } from "@/lib/challan-pdf";
import { departments } from "@/lib/departments";
import { formatPKR, violationTypes } from "@/lib/violations";

type User = { userId?: string; memberId: string; name: string; role: "ADMIN" | "MEMBER" };
type Member = { id: string; member_id: string; name: string; active: boolean; created_at: string };
type Challan = {
  id: string; challan_no: string; employee_name: string; employee_id: string; department: string; location: string;
  incident_date: string; incident_time: string; violation_id: string; violation_type: string; violation_detail: string;
  hse_comments: string; warning_stage: number; penalty_amount: number; supervisor_name: string; area_incharge: string;
  created_at: string; users?: { name: string; member_id: string };
};

const blankForm = { employeeName: "", employeeId: "", department: "", location: "", incidentDate: new Date().toISOString().slice(0, 10), incidentTime: "", violationId: "", violationDetail: "", hseComments: "", warningStage: 1, supervisorName: "", areaIncharge: "" };
const dateTime = (value: string) => new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
const formatChallanDate = (value: string) => new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));

export default function ChallanApp() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState("overview");
  const [challans, setChallans] = useState<Challan[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [selected, setSelected] = useState<Challan | null>(null);
  const [form, setForm] = useState(blankForm);
  const [filters, setFilters] = useState({ employeeName: "", member: "" });
  const [login, setLogin] = useState({ memberId: "", password: "" });
  const [memberForm, setMemberForm] = useState({ memberId: "", name: "", password: "" });
  const [profileForm, setProfileForm] = useState({ name: "", currentPassword: "", newPassword: "", confirmPassword: "" });
  const [profileImage, setProfileImage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  const call = useCallback(async (url: string, init?: RequestInit) => {
    const response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Something went wrong.");
    return result;
  }, []);

  const refresh = useCallback(async (currentUser: User, query: typeof filters) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => { if (value) params.set(key, value); });
    const [challanResult, memberResult] = await Promise.all([
      call(`/api/challans?${params.toString()}`),
      currentUser.role === "ADMIN" ? call("/api/members") : Promise.resolve({ members: [] }),
    ]);
    setChallans(challanResult.challans);
    if (currentUser.role === "ADMIN") setMembers(memberResult.members);
  }, [call]);

  useEffect(() => {
    call("/api/auth/session").then(async ({ user: signedIn }: { user: User | null }) => {
      if (signedIn) { setUser(signedIn); setProfileImage(window.localStorage.getItem(`mmcl-profile-image:${signedIn.memberId}`) || ""); setProfileForm({ name: signedIn.name, currentPassword: "", newPassword: "", confirmPassword: "" }); await refresh(signedIn, { employeeName: "", member: "" }); }
    }).catch((reason: Error) => setError(reason.message)).finally(() => setLoading(false));
  }, [call, refresh]);

  const stats = useMemo(() => ({ total: challans.length, warnings: challans.filter((row) => row.warning_stage === 1).length, penalties: challans.reduce((sum, row) => sum + row.penalty_amount, 0), today: challans.filter((row) => row.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10)).length }), [challans]);

  async function handleLogin(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { const result = await call("/api/auth/login", { method: "POST", body: JSON.stringify(login) }); setUser(result.user); setProfileImage(window.localStorage.getItem(`mmcl-profile-image:${result.user.memberId}`) || ""); setProfileForm({ name: result.user.name, currentPassword: "", newPassword: "", confirmPassword: "" }); await refresh(result.user, filters); }
    catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); setLoading(false); }
  }

  async function logout() { await call("/api/auth/logout", { method: "POST" }).catch(() => null); setUser(null); setProfileImage(""); setProfileForm({ name: "", currentPassword: "", newPassword: "", confirmPassword: "" }); setChallans([]); setMembers([]); setActive("overview"); }

  async function downloadSelectedPdf() {
    if (!selected || !user) return;
    setPdfBusy(true);
    setError("");
    try {
      await downloadChallanPdf(selected, selected.users?.name || user.name, selected.users?.member_id || user.memberId);
    } catch (reason) {
      setError((reason as Error).message || "Could not download this PDF.");
    } finally {
      setPdfBusy(false);
    }
  }

  async function submitChallan(event: FormEvent) {
    event.preventDefault(); if (!user) return; setBusy(true); setError("");
    try {
      const { challan } = await call("/api/challans", { method: "POST", body: JSON.stringify(form) });
      setNotice(`Challan ${challan.challan_no} saved. It is now available in the admin register.`);
      setSelected(challan); setForm({ ...blankForm, incidentDate: new Date().toISOString().slice(0, 10) }); await refresh(user, filters);
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }

  async function submitMember(event: FormEvent) {
    event.preventDefault(); if (!user) return; setBusy(true); setError(""); setNotice("");
    try { await call("/api/members", { method: "POST", body: JSON.stringify(memberForm) }); setMemberForm({ memberId: "", name: "", password: "" }); setNotice("Member account created."); await refresh(user, filters); }
    catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }

  async function deleteMember(member: Member) {
    if (!user || !window.confirm(`Remove ${member.name}'s access? Existing challans will be kept.`)) return;
    setBusy(true); setError(""); setNotice("");
    try { await call("/api/members", { method: "DELETE", body: JSON.stringify({ memberId: member.id }) }); setNotice(`${member.name} was removed from active members.`); await refresh(user, filters); }
    catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if ((profileForm.newPassword || profileForm.confirmPassword) && profileForm.newPassword !== profileForm.confirmPassword) {
      setError("New password and confirmation do not match."); return;
    }
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await call("/api/auth/profile", { method: "POST", body: JSON.stringify(profileForm) });
      setUser(result.user);
      setProfileForm({ name: result.user.name, currentPassword: "", newPassword: "", confirmPassword: "" });
      setNotice("Profile updated successfully.");
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }

  function chooseProfileImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) { setError("Choose an image file."); return; }
    if (file.size > 10 * 1024 * 1024) { setError("Choose a photo smaller than 10 MB."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const source = new window.Image();
      source.onload = () => {
        const ratio = Math.min(1, 512 / Math.max(source.width, source.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(source.width * ratio));
        canvas.height = Math.max(1, Math.round(source.height * ratio));
        canvas.getContext("2d")?.drawImage(source, 0, 0, canvas.width, canvas.height);
        const image = canvas.toDataURL("image/jpeg", .82);
        try { window.localStorage.setItem(`mmcl-profile-image:${user.memberId}`, image); setProfileImage(image); setNotice("Profile photo updated."); setError(""); }
        catch { setError("This photo could not be saved on this device. Choose a smaller image."); }
      };
      source.onerror = () => setError("This image could not be opened.");
      source.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    event.currentTarget.value = "";
  }

  async function downloadRowPdf(row: Challan) {
    if (!user) return;
    setPdfBusy(true); setError("");
    try { await downloadChallanPdf(row, row.users?.name || user.name, row.users?.member_id || user.memberId); }
    catch (reason) { setError((reason as Error).message || "Could not download this PDF."); }
    finally { setPdfBusy(false); }
  }

  async function printRowPdf(row: Challan) {
    if (!user) return;
    setPdfBusy(true); setError("");
    try { await printChallanPdf(row, row.users?.name || user.name, row.users?.member_id || user.memberId); }
    catch (reason) { setError((reason as Error).message || "Could not prepare this PDF for printing."); }
    finally { setPdfBusy(false); }
  }

  async function applyFilters(event: FormEvent) { event.preventDefault(); if (!user) return; setBusy(true); try { await refresh(user, filters); } catch (reason) { setError((reason as Error).message); } finally { setBusy(false); } }

  if (loading) return <div className="loading-screen"><span className="brand-mark">M</span><span>Loading safety register</span></div>;
  if (!user) return <main className="login-shell"><div className="login-card"><div className="brand-lockup"><span className="brand-mark">M</span><div><strong>MASTER</strong><span>SAFETY OPERATIONS</span></div></div><div className="eyebrow">MMCL-HSE PORTAL</div><h1>Welcome back</h1><p className="muted">Sign in to manage workplace safety warnings.</p><form onSubmit={handleLogin} className="stack-form"><label>Member ID<input autoComplete="username" value={login.memberId} onChange={(e) => setLogin({ ...login, memberId: e.target.value })} placeholder="Enter your member ID" required /></label><label>Password<input type="password" autoComplete="current-password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} placeholder="Enter your password" required /></label>{error && <div className="alert error">{error}</div>}<button className="button primary full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}<span>→</span></button></form><div className="login-footer">Safety starts with everyone.<span> MMCL HSE</span></div></div><div className="login-art"><div className="art-orb orb-one"/><div className="art-orb orb-two"/><div className="art-copy"><span className="eyebrow light">SAFE WORK. EVERY SHIFT.</span><h2>Every safe choice<br/>makes a difference.</h2><p>A single place to record, review and learn from safety observations across MMCL.</p><div className="art-stat"><strong>01</strong><span>One shared safety register</span></div></div><div className="art-bottom">MASTER MOTOR CORPORATION · HSE</div></div></main>;

  const nav = [{ id: "overview", label: "Overview", icon: "◫" }, ...(user.role !== "ADMIN" ? [{ id: "new", label: "New challan", icon: "+" }] : []), { id: "history", label: "Challan register", icon: "▤" }, ...(user.role === "ADMIN" ? [{ id: "members", label: "Members", icon: "♙" }] : []), { id: "profile", label: "Profile", icon: "◉" }];
  const chosenViolation = violationTypes.find((row) => row.id === form.violationId);

  return <div className="app-shell">
    <aside className="sidebar"><div className="side-brand"><Image src="/mmcl-logo.jpg" width={1152} height={864} unoptimized alt="Master Motor Corporation" className="sidebar-logo"/></div><div className="workspace-label">WORKSPACE</div><nav>{nav.map((item) => <button key={item.id} className={`nav-item ${active === item.id ? "active" : ""}`} onClick={() => { setActive(item.id); setError(""); setNotice(""); }}><span className="nav-icon">{item.icon}</span>{item.label}{item.id === "history" && <span className="nav-count">{challans.length}</span>}</button>)}</nav><div className="sidebar-bottom"><button className="profile-row" onClick={() => setActive("profile")}><span className="avatar">{profileImage ? <Image src={profileImage} width={40} height={40} unoptimized alt=""/> : user.name.slice(0, 1).toUpperCase()}</span><span className="profile-info"><strong>{user.name}</strong><span>{user.role === "ADMIN" ? "Administrator" : `Member · ${user.memberId}`}</span></span><span className="profile-chevron">›</span></button></div></aside>
    <main className="main-area"><header className="topbar"><div className="topbar-leading"><Image src="/mmcl-logo.jpg" width={1152} height={864} unoptimized alt="" className="topbar-logo"/><div className="topbar-heading"><strong>MMCL-HSE PORTAL</strong></div></div><div className="topbar-right"><button className="topbar-logout" onClick={logout} title="Sign out"><span aria-hidden="true">↗</span><span>Logout</span></button></div></header>
      <div className="page-content">
        {error && <div className="alert error"><span>!</span>{error}<button onClick={() => setError("")}>×</button></div>}{notice && <div className="alert success"><span>✓</span>{notice}<button onClick={() => setNotice("")}>×</button></div>}
        {active === "overview" && <div className="overview-page">
          <div className="page-heading"><div><div className="eyebrow">YOUR SAFETY AT A GLANCE</div><h1>{user.role === "ADMIN" ? "Admin" : <>Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, {user.name.split(" ")[0]} <span className="wave">✳</span></>}</h1><p className="muted">Keep track of safety warnings and workplace observations.</p></div>{user.role !== "ADMIN" && <button className="button primary" onClick={() => setActive("new")}><span>＋</span> Create challan</button>}</div>
          <section className="stats-grid"><Stat label="Total challans" value={stats.total.toString().padStart(2,"0")} note="In your register" icon="▤"/><Stat label="Today" value={stats.today.toString().padStart(2,"0")} note="Submitted today" icon="◷"/><Stat label="Written warnings" value={stats.warnings.toString().padStart(2,"0")} note="First warning stage" icon="⚑"/><Stat label="Penalties recorded" value={formatPKR(stats.penalties)} note="Across listed challans" icon="₨"/></section>
          <section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent challans</h2><p>Latest safety warnings in the register</p></div><button className="text-button" onClick={() => setActive("history")}>View register <span>→</span></button></div><ChallanTable rows={challans.slice(0, 5)} onSelect={setSelected} onDownload={downloadRowPdf} onPrint={printRowPdf}/></section>
          <div className="bottom-note"><span>✳</span><div><strong>Make every observation count</strong><p>Clear details help teams act quickly and prevent repeat incidents.</p></div></div>
        </div>}

        {active === "new" && user.role !== "ADMIN" && <><div className="page-heading"><div><div className="eyebrow">SAFETY OPERATIONS / NEW RECORD</div><h1>Create a challan</h1><p className="muted">Record the worker, violation and HSE follow-up.</p></div><span className="save-hint"><span className="live-dot"/> Saved to shared register</span></div><form className="challan-form panel" onSubmit={submitChallan}>
          <div className="form-section-title"><span className="step-number">01</span><div><h2>Worker information</h2><p>Details of the employee involved in the observation.</p></div></div>
          <div className="form-grid"><Field label="Name of MMCL employee"><input required value={form.employeeName} onChange={(e) => setForm({ ...form, employeeName: e.target.value })} placeholder="Employee full name"/></Field><Field label="Employee ID"><input required value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} placeholder="e.g. MMCL-2041"/></Field><Field label="Department"><select required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}><option value="" disabled>Select department</option>{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select></Field><Field label="Work location (optional)"><input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Area / site location"/></Field><Field label="Observation date"><input type="date" required value={form.incidentDate} onChange={(e) => setForm({ ...form, incidentDate: e.target.value })}/></Field><Field label="Observation time"><input type="time" required value={form.incidentTime} onChange={(e) => setForm({ ...form, incidentTime: e.target.value })}/></Field></div>
          <div className="form-divider"/><div className="form-section-title"><span className="step-number">02</span><div><h2>Violation details</h2><p>Select a safety violation and add the observation details.</p></div></div>
          <div className="form-grid violation-select-grid"><Field label="Violation type"><select required value={form.violationId} onChange={(e) => { const violation = violationTypes.find((item) => item.id === e.target.value); setForm({ ...form, violationId: e.target.value, violationDetail: violation?.detail || "" }); }}><option value="" disabled>Select violation</option>{violationTypes.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></Field></div>
          {chosenViolation && <div className="fee-preview"><span><span className="live-dot"/> Schedule amount · {formatPKR(chosenViolation.amount)}</span><strong>{form.warningStage === 1 ? "Written warning — no penalty" : form.warningStage === 2 ? `2nd warning — ${formatPKR(chosenViolation.amount)}` : "3rd warning — corrective action"}</strong></div>}
          <div className="form-grid detail-grid"><Field label="Warning category"><select required value={form.warningStage} onChange={(e) => setForm({ ...form, warningStage: Number(e.target.value) })}><option value={1}>1st warning · Written warning</option><option value={2}>2nd warning · Penalty applies</option><option value={3}>3rd warning · Action per situation</option></select></Field><Field label="Safety supervisor name"><input required value={form.supervisorName} onChange={(e) => setForm({ ...form, supervisorName: e.target.value })} placeholder="Supervisor full name"/></Field><Field label="Violation description" className="wide"><textarea required rows={3} value={form.violationDetail} onChange={(e) => setForm({ ...form, violationDetail: e.target.value })}/></Field><Field label="HSE comments" className="wide"><textarea required rows={3} value={form.hseComments} onChange={(e) => setForm({ ...form, hseComments: e.target.value })} placeholder="Additional comments or corrective action"/></Field><Field label="Area incharge"><input required value={form.areaIncharge} onChange={(e) => setForm({ ...form, areaIncharge: e.target.value })} placeholder="Area incharge name"/></Field></div>
          <div className="form-actions"><span>Submitted as <strong>{user.name}</strong> · {user.memberId}</span><button disabled={busy || !form.violationId} className="button primary">{busy ? "Saving…" : "Save & generate challan"}<span>→</span></button></div>
        </form></>}

        {active === "history" && <><div className="page-heading"><div><div className="eyebrow">SAFETY RECORDS</div><h1>{user.role === "ADMIN" ? "Challan register" : "My challans"}</h1><p className="muted">{user.role === "ADMIN" ? "Review and filter safety challans submitted by all members." : "A record of your submitted safety challans."}</p></div>{user.role !== "ADMIN" && <button className="button primary" onClick={() => setActive("new")}>＋ New challan</button>}</div><form onSubmit={applyFilters} className="filter-bar panel"><div className="search-field"><span>⌕</span><input aria-label="Employee name filter" value={filters.employeeName} onChange={(e) => setFilters({ ...filters, employeeName: e.target.value })} placeholder="Employee name"/></div>{user.role === "ADMIN" && <select aria-label="Member name filter" value={filters.member} onChange={(e) => setFilters({ ...filters, member: e.target.value })}><option value="">All member names</option>{members.map((m) => <option value={m.id} key={m.id}>{m.name} · {m.member_id}</option>)}</select>}<button className="button outline" disabled={busy}>Filter</button><button className="clear-button" type="button" onClick={async () => { const next = { employeeName: "", member: "" }; setFilters(next); if (user) await refresh(user, next); }}>Clear</button></form><section className="panel register-panel"><div className="panel-heading"><div><h2>All records <span className="small-count">{challans.length}</span></h2><p>Most recent submissions first</p></div><span className="save-hint"><span className="live-dot"/> Live register</span></div><ChallanTable rows={challans} admin={user.role === "ADMIN"} onSelect={setSelected} onDownload={downloadRowPdf} onPrint={printRowPdf}/></section></>}

        {active === "members" && user.role === "ADMIN" && <><div className="page-heading"><div><div className="eyebrow">ADMINISTRATION</div><h1>Member accounts</h1><p className="muted">Create login accounts for staff submitting challans.</p></div><span className="member-total"><strong>{members.length.toString().padStart(2, "0")}</strong> members</span></div><div className="members-layout"><section className="panel create-member"><div className="panel-heading"><div><h2>Add a member</h2><p>Share these sign-in details with the staff member.</p></div><span className="step-number">＋</span></div><form onSubmit={submitMember} className="stack-form"><Field label="Member ID"><input required value={memberForm.memberId} onChange={(e) => setMemberForm({ ...memberForm, memberId: e.target.value })} placeholder="Unique login ID"/></Field><Field label="Member name"><input required value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} placeholder="Full name"/></Field><Field label="Temporary password"><input required type="password" minLength={8} value={memberForm.password} onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })} placeholder="At least 8 characters"/></Field><div className="password-note">Use a unique password with at least 8 characters.</div><button className="button primary full" disabled={busy}>Create member account <span>→</span></button></form></section><section className="panel member-list"><div className="panel-heading"><div><h2>Active members</h2><p>People with access to the member portal</p></div></div>{members.length ? members.map((member, index) => <div className="member-row" key={member.id}><div className={`avatar avatar-${index % 5}`}>{member.name.slice(0, 1).toUpperCase()}</div><div className="member-data"><strong>{member.name}</strong><span>{member.member_id}</span></div><button type="button" className="member-delete" onClick={() => deleteMember(member)} disabled={busy}>Delete</button></div>) : <Empty message="No members yet. Add the first account to get started."/>}</section></div></>}
        {active === "profile" && <><div className="page-heading"><div><div className="eyebrow">ACCOUNT SETTINGS</div><h1>My profile</h1><p className="muted">Manage your account details, profile photo and password.</p></div><span className="profile-role-chip">{user.role === "ADMIN" ? "Administrator" : "Member account"}</span></div><div className="profile-layout"><section className="panel profile-settings"><div className="profile-card-header"><div><h2>Personal details</h2><p>Update the name shown in your challans and portal.</p></div></div><div className="profile-photo-block"><div className="profile-photo">{profileImage ? <Image src={profileImage} width={104} height={104} unoptimized alt="Profile photo"/> : <span>{user.name.slice(0, 1).toUpperCase()}</span>}</div><div><strong>Profile photo</strong><p>Square images work best. Saved on this device.</p><label className="button outline profile-upload">Choose photo<input type="file" accept="image/*" onChange={chooseProfileImage}/></label></div></div><form onSubmit={saveProfile} className="profile-form"><Field label="Full name"><input required value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} autoComplete="name"/></Field><div className="profile-divider"><span>Password security</span></div><p className="profile-password-hint">Leave password fields empty if you only want to update your name.</p><Field label="Current password"><input type="password" autoComplete="current-password" value={profileForm.currentPassword} onChange={(e) => setProfileForm({ ...profileForm, currentPassword: e.target.value })} required={Boolean(profileForm.newPassword)}/></Field><div className="profile-password-grid"><Field label="New password"><input type="password" minLength={8} autoComplete="new-password" value={profileForm.newPassword} onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })} placeholder="At least 8 characters"/></Field><Field label="Confirm new password"><input type="password" minLength={8} autoComplete="new-password" value={profileForm.confirmPassword} onChange={(e) => setProfileForm({ ...profileForm, confirmPassword: e.target.value })} placeholder="Repeat new password"/></Field></div><div className="profile-actions"><span>Member ID <strong>{user.memberId}</strong></span><button className="button primary" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></div></form></section><aside className="profile-security panel"><span className="profile-security-icon">⌑</span><h2>Account security</h2><p>Your password is stored as a secure hash. Changing it will update this account immediately.</p><div><span>Account type</span><strong>{user.role === "ADMIN" ? "Administrator" : "Member"}</strong></div><div><span>Member ID</span><strong>{user.memberId}</strong></div></aside></div></>}
      </div>
    </main>
    {selected && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null); }}><div className="detail-modal"><div className="modal-heading"><div><span className="eyebrow">CHALLAN RECORD</span><h2>{selected.challan_no}</h2></div><button className="icon-button close-button" onClick={() => setSelected(null)}>×</button></div><div className="modal-summary"><span className="warning-pill">{selected.warning_stage === 1 ? "1st warning" : selected.warning_stage === 2 ? "2nd warning" : "3rd warning"}</span><span className="muted">Submitted {dateTime(selected.created_at)}</span></div><ChallanDocument challan={selected} submittedBy={selected.users?.name || user.name} submittedById={selected.users?.member_id || user.memberId}/><div className="modal-actions"><button className="button outline" onClick={() => setSelected(null)}>Close</button><button className="button primary" onClick={downloadSelectedPdf} disabled={pdfBusy}>{pdfBusy ? "Preparing PDF…" : "↓ Download PDF"}</button></div></div></div>}
  </div>;
}

function Stat({ label, value, note, icon }: { label: string; value: string; note: string; icon: string }) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong className="stat-value">{value}</strong><span className="stat-note">{note}</span></div>; }
function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) { return <label className={`field ${className}`}><span>{label}</span>{children}</label>; }
function Empty({ message }: { message: string }) { return <div className="empty-state"><span>▤</span><strong>Nothing here yet</strong><p>{message}</p></div>; }
function ChallanTable({ rows, onSelect, onDownload, onPrint, admin = false }: { rows: Challan[]; onSelect: (row: Challan) => void; onDownload: (row: Challan) => void; onPrint: (row: Challan) => void; admin?: boolean }) {
  if (!rows.length) return <Empty message="Submitted challans will appear here."/>;
  return <div className="table-scroll"><table className="data-table"><thead><tr><th>CHALLAN</th><th>EMPLOYEE</th><th>VIOLATION</th><th>WARNING</th>{admin && <th>SUBMITTED BY</th>}<th>DATE</th><th>AMOUNT</th><th className="actions-heading">ACTIONS</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id} onClick={() => onSelect(row)}><td><strong className="challan-id">{row.challan_no}</strong></td><td><strong>{row.employee_name}</strong><span className="sub-cell">{row.employee_id} · {row.department}</span></td><td>{row.violation_type}</td><td><span className="warning-pill">{row.warning_stage === 1 ? "1st warning" : row.warning_stage === 2 ? "2nd warning" : "3rd warning"}</span></td>{admin && <td><strong>{row.users?.name || "—"}</strong><span className="sub-cell">{row.users?.member_id || ""}</span></td>}<td>{formatChallanDate(row.incident_date)}</td><td className={row.penalty_amount ? "amount-cell" : "muted"}>{row.penalty_amount ? formatPKR(row.penalty_amount) : "—"}</td><td className="row-actions-cell"><div className="row-actions"><button type="button" className="row-action-icon" title="Print challan" aria-label={`Print ${row.challan_no}`} onClick={(event) => { event.stopPropagation(); onPrint(row); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z"/><path d="M17 11h.01"/></svg></button><button type="button" className="row-action-icon" title="Download PDF" aria-label={`Download ${row.challan_no} PDF`} onClick={(event) => { event.stopPropagation(); onDownload(row); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v4h14v-4"/></svg></button></div></td></tr>)}</tbody></table></div>;
}
