import { violationTypes } from "@/lib/violations";
import { rowsForSchedulePage } from "@/lib/safety-schedule";

type DocumentChallan = {
  challan_no: string; employee_name: string; employee_id: string; department: string; location: string;
  incident_date: string; incident_time: string; violation_id: string; violation_type: string; violation_detail: string;
  hse_comments: string; warning_stage: number; penalty_amount: number; supervisor_name: string; area_incharge: string; created_at: string;
};

const printedViolationIds = ["ppes", "work-permit", "safety-belt", "scaffold", "crane", "electrical-safety", "gas-cylinder", "power-tools", "smoking", "housekeeping", "unsafe-act", "hygiene", "emergency-exit", "vehicle-safety"];

function ScheduleLogo() {
  return <svg className="schedule-logo" viewBox="0 0 360 225" role="img" aria-label="Master Motor Corporation">
    <defs><linearGradient id="silverFrame" x1="0" y1="0" x2="360" y2="160"><stop stopColor="#e2e8f0"/><stop offset=".4" stopColor="#94a3b8"/><stop offset=".7" stopColor="#cbd5e1"/><stop offset="1" stopColor="#64748b"/></linearGradient><linearGradient id="redBar" x1="20" y1="20" x2="340" y2="100"><stop stopColor="#dc2626"/><stop offset=".5" stopColor="#c8102e"/><stop offset="1" stopColor="#991b1b"/></linearGradient><linearGradient id="chromeBar" x1="20" y1="80" x2="360" y2="160"><stop stopColor="#64748b"/><stop offset=".35" stopColor="#e2e8f0"/><stop offset=".65" stopColor="#94a3b8"/><stop offset="1" stopColor="#475569"/></linearGradient></defs>
    <polygon points="12,32 104,6 180,32 256,6 348,32 348,162 256,134 180,162 104,134 12,162" fill="url(#silverFrame)" stroke="#475569" strokeWidth="2"/>
    {[38,59,80].map((y) => <polygon key={y} points={`24,${y} 104,${y-23} 180,${y} 256,${y-23} 336,${y} 336,${y+14} 256,${y-9} 180,${y+14} 104,${y-9} 24,${y+14}`} fill="url(#redBar)"/>)}
    {[101,122,143].map((y) => <polygon key={y} points={`24,${y} 104,${y-23} 180,${y} 256,${y-23} 336,${y} 336,${y+14} 256,${y-9} 180,${y+14} 104,${y-9} 24,${y+14}`} fill="url(#chromeBar)"/>)}
    <text x="180" y="196" textAnchor="middle" fill="#374151" fontFamily="Arial, sans-serif" fontSize="34" fontWeight="900" fontStyle="italic" letterSpacing="5">MASTER</text><text x="180" y="218" textAnchor="middle" fill="#4b5563" fontFamily="Arial, sans-serif" fontSize="14.5" fontWeight="700" letterSpacing="3.2">MOTOR CORPORATION</text>
  </svg>;
}

function SchedulePage({ page }: { page: number }) {
  return <section className="template-page schedule-page" aria-label={`Page ${page} of 4 — Safety Violation and Penalty Schedule`}>
    <div className="schedule-sheet">
      <div>
        <header className="schedule-header"><ScheduleLogo/><div className="schedule-meta"><div>Date of release: <strong>26 Mar 2026</strong></div><div>Issue-01</div><div className="schedule-page-number">Page {page} of 4</div></div></header>
        <h2 className="schedule-title">Safety Violation &amp; Penalty Schedule</h2>
        <table className="schedule-table"><colgroup><col className="schedule-sno"/><col/><col className="schedule-warn1"/><col className="schedule-warn2"/><col className="schedule-warn3"/></colgroup>
          <thead><tr><th>S.<br/>No</th><th>Safety Violation Type</th><th>1<sup>st</sup><br/>warning</th><th>Penalty<br/>against 2<sup>nd</sup><br/>warning</th><th>3<sup>rd</sup><br/>Warning</th></tr></thead>
          <tbody>{rowsForSchedulePage(page).map((row) => <tr key={row.number}><td className="schedule-number">{row.number}</td><td>{row.details ? <div className="schedule-crane-details">{row.details.map((part) => <p key={part.label}><strong>{part.label}</strong>{part.text}</p>)}</div> : row.description}</td><td className="schedule-centered">Only<br/>written<br/>warning</td><td className="schedule-penalty">PKR {row.penalty}/-</td><td className="schedule-third">one day will be off or action will be taken as per the situation</td></tr>)}</tbody>
        </table>
      </div>
      <footer className="schedule-footer">Master Motor Corporation Limited · HSE Department · Controlled Document (Page {page} of 4)</footer>
    </div>
  </section>;
}

export default function ChallanDocument({ challan, submittedBy, submittedById }: { challan: DocumentChallan; submittedBy: string; submittedById: string }) {
  const incidentDate = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(challan.incident_date));
  const issued = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(challan.created_at));
  const time = challan.incident_time ? new Intl.DateTimeFormat("en-PK", { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(`2000-01-01T${challan.incident_time}:00`)) : "";
  const warning = challan.warning_stage === 1 ? "1st warning - Written" : challan.warning_stage === 2 ? "2nd warning - Penalty" : "3rd warning - Action";
  const penalty = challan.penalty_amount ? `PKR ${new Intl.NumberFormat("en-PK").format(challan.penalty_amount)}/-` : "None";
  const options = printedViolationIds.map((id) => violationTypes.find((row) => row.id === id)).filter((row): row is (typeof violationTypes)[number] => Boolean(row));
  const selectedIsAdditional = !printedViolationIds.includes(challan.violation_id);
  const submitted = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(challan.created_at)).replace(" ", "-").replace(" ", "-");
  const submittedTime = new Intl.DateTimeFormat("en-PK", { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(challan.created_at));

  return <div className="challan-document">
    <section className="template-page template-page-one first-page-a4">
      <article className="first-page-sheet" aria-label="Safety Warning for MMCL employees">
        <header className="first-page-header">
          <ScheduleLogo/>
          <div className="first-page-meta">
            <div><span>Date of release:</span> <strong>{issued}</strong></div>
            <div className="first-page-number">{challan.challan_no}</div>
            <div className="first-page-number">Page 1 of 4</div>
          </div>
        </header>

        <h1 className="first-page-title">Safety Warning for MMCL employees</h1>

        <div className="first-page-field first-page-name"><span>Name of MMCL employee:</span><strong>{challan.employee_name}</strong></div>
        <div className="first-page-grid first-page-two">
          <div className="first-page-field"><span>Employee ID:</span><strong>{challan.employee_id}</strong></div>
          <div className="first-page-field"><span>Department:</span><strong>{challan.department}</strong></div>
        </div>
        <div className="first-page-grid first-page-three">
          <div className="first-page-field"><span>Location:</span><strong>{challan.location}</strong></div>
          <div className="first-page-field"><span>Date:</span><strong>{incidentDate}</strong></div>
          <div className="first-page-field"><span>Time:</span><strong>{time}</strong></div>
        </div>

        <section className="first-page-violations">
          <div className="first-page-section-label">Violation Type:</div>
          <div className="first-page-violation-grid">
            {options.map((option) => <div className="first-page-violation" key={option.id}><span>{option.label}</span><i>{challan.violation_id === option.id ? "✓" : ""}</i></div>)}
            {selectedIsAdditional ? <div className="first-page-violation"><span>{challan.violation_type}</span><i>✓</i></div> : <span aria-hidden="true" />}
          </div>
        </section>

        <section className="first-page-text-section">
          <div className="first-page-section-label">Detail of HSE violation:</div>
          <div className="first-page-ruled-text">{challan.violation_detail}</div>
          <div className="first-page-blank-lines" aria-hidden="true" />
        </section>
        <section className="first-page-text-section first-page-comments">
          <div className="first-page-section-label">HSE comments:</div>
          <div className="first-page-ruled-text">{challan.hse_comments}</div>
          <div className="first-page-blank-lines" aria-hidden="true" />
        </section>

        <div className="first-page-grid first-page-two first-page-result">
          <div className="first-page-field"><span>Warning category:</span><strong>{warning}</strong></div>
          <div className="first-page-field"><span>Penalty charged:</span><strong>{penalty}</strong></div>
        </div>
        <div className="first-page-grid first-page-two first-page-signatures">
          <div className="first-page-field"><span>Safety supervisor name:</span><strong>{challan.supervisor_name}</strong></div>
          <div className="first-page-field"><span>Safety supervisor sign:</span><strong>&nbsp;</strong></div>
        </div>
        <div className="first-page-grid first-page-two first-page-area">
          <div className="first-page-field"><span>Area Incharge:</span><strong>{challan.area_incharge}</strong></div>
          <span aria-hidden="true" />
        </div>

        <footer className="first-page-footer">Submitted by {submittedBy} ({submittedById}) · {submitted}, {submittedTime}</footer>
      </article>
    </section>
    {[2, 3, 4].map((page) => <SchedulePage page={page} key={page} />)}
  </div>;
}
