import { violationTypes } from "@/lib/violations";
import { rowsForSchedulePage } from "@/lib/safety-schedule";

type ChallanPdfData = {
  challan_no: string;
  employee_name: string;
  employee_id: string;
  department: string;
  location: string;
  incident_date: string;
  incident_time: string;
  violation_id: string;
  violation_type: string;
  violation_detail: string;
  hse_comments: string;
  warning_stage: number;
  penalty_amount: number;
  supervisor_name: string;
  area_incharge: string;
  created_at: string;
};

const pageWidth = 2040;
const firstPageHeight = 2887;

function dateLabel(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(value));
}

function wrapWords(ctx: CanvasRenderingContext2D, value: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of value.replace(/\s+/g, " ").trim().split(" ").filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) { line = candidate; continue; }
    if (line) lines.push(line);
    line = "";
    for (const char of word) {
      if (line && ctx.measureText(line + char).width > maxWidth) { lines.push(line); line = char; }
      else line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawPageText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, weight = 500, color = "#111827", maxWidth = Infinity, align: CanvasTextAlign = "left") {
  ctx.font = `${weight} ${size}px Arial, sans-serif`;
  ctx.fillStyle = color;
  ctx.textBaseline = "top";
  ctx.textAlign = align;
  if (ctx.measureText(text).width > maxWidth) {
    while (size > 9 && ctx.measureText(text).width > maxWidth) {
      size -= 0.5;
      ctx.font = `${weight} ${size}px Arial, sans-serif`;
    }
  }
  if (Number.isFinite(maxWidth)) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
}

function drawPageField(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, label: string, value: string, labelFont = 13.5) {
  ctx.font = `500 ${labelFont}px Arial, sans-serif`;
  ctx.fillStyle = "#111827";
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText(label, x, y);
  const valueX = x + ctx.measureText(label).width + 8;
  const lineY = y + 23.5;
  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 1.25;
  ctx.beginPath(); ctx.moveTo(valueX, lineY); ctx.lineTo(x + width, lineY); ctx.stroke();
  drawPageText(ctx, value || "", valueX + 10, y + 4, 13.5, 500, "#111827", x + width - valueX - 12);
}

function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(.2056, .2056);
  const silverFrame = ctx.createLinearGradient(0, 0, 360, 160);
  silverFrame.addColorStop(0, "#e2e8f0"); silverFrame.addColorStop(.4, "#94a3b8"); silverFrame.addColorStop(.7, "#cbd5e1"); silverFrame.addColorStop(1, "#64748b");
  const redBar = ctx.createLinearGradient(20, 20, 340, 100);
  redBar.addColorStop(0, "#dc2626"); redBar.addColorStop(.5, "#c8102e"); redBar.addColorStop(1, "#991b1b");
  const chromeBar = ctx.createLinearGradient(20, 80, 360, 160);
  chromeBar.addColorStop(0, "#64748b"); chromeBar.addColorStop(.35, "#e2e8f0"); chromeBar.addColorStop(.65, "#94a3b8"); chromeBar.addColorStop(1, "#475569");
  const polygon = (points: number[][], fill: string | CanvasGradient, stroke?: string) => {
    ctx.beginPath(); points.forEach(([px, py], index) => index ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  };
  polygon([[12,32],[104,6],[180,32],[256,6],[348,32],[348,162],[256,134],[180,162],[104,134],[12,162]], silverFrame, "#475569");
  for (const top of [38, 59, 80]) polygon([[24,top],[104,top-23],[180,top],[256,top-23],[336,top],[336,top+14],[256,top-9],[180,top+14],[104,top-9],[24,top+14]], redBar);
  for (const top of [101, 122, 143]) polygon([[24,top],[104,top-23],[180,top],[256,top-23],[336,top],[336,top+14],[256,top-9],[180,top+14],[104,top-9],[24,top+14]], chromeBar);
  const drawTrackedText = (text: string, center: number, baseline: number, tracking: number) => {
    const characters = Array.from(text);
    const width = characters.reduce((total, character) => total + ctx.measureText(character).width, 0) + tracking * (characters.length - 1);
    let cursor = center - width / 2;
    for (const character of characters) { ctx.fillText(character, cursor, baseline); cursor += ctx.measureText(character).width + tracking; }
  };
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  ctx.font = "italic 900 34px Arial, sans-serif"; ctx.fillStyle = "#374151"; drawTrackedText("MASTER", 180, 196, 5);
  ctx.font = "700 14.5px Arial, sans-serif"; ctx.fillStyle = "#4b5563"; drawTrackedText("MOTOR CORPORATION", 180, 218, 3.2);
  ctx.restore();
}

function drawRuledBlock(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, width: number) {
  ctx.font = "400 13px Arial, sans-serif";
  const lines = wrapWords(ctx, value, width - 12);
  const visibleLines = lines.length ? lines : [""];
  visibleLines.forEach((line, index) => {
    const lineY = y + index * 30;
    drawPageText(ctx, line, x + 6, lineY + 6, 13, 400, "#111827", width - 12);
    ctx.strokeStyle = "#374151"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, lineY + 29.2); ctx.lineTo(x + width, lineY + 29.2); ctx.stroke();
  });
  const blankY = y + visibleLines.length * 30;
  for (let index = 0; index < 2; index++) {
    const lineY = blankY + index * 30;
    ctx.beginPath(); ctx.moveTo(x, lineY + 29.2); ctx.lineTo(x + width, lineY + 29.2); ctx.stroke();
  }
  return visibleLines.length * 30 + 60;
}

function loadPageCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = pageWidth;
  canvas.height = firstPageHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the PDF page.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

function drawChallan(ctx: CanvasRenderingContext2D, challan: ChallanPdfData, submittedBy: string, submittedById: string) {
  const issued = dateLabel(challan.created_at, { day: "2-digit", month: "short", year: "numeric" });
  const incident = dateLabel(challan.incident_date, { day: "2-digit", month: "short", year: "numeric" });
  const time = challan.incident_time ? new Intl.DateTimeFormat("en-PK", { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(`2000-01-01T${challan.incident_time}:00`)) : "";
  const warning = challan.warning_stage === 1 ? "1st warning - Written" : challan.warning_stage === 2 ? "2nd warning - Penalty" : "3rd warning - Action";
  const penalty = challan.penalty_amount ? `PKR ${new Intl.NumberFormat("en-PK").format(challan.penalty_amount)}/-` : "None";
  const scale = ctx.canvas.width / (210 / 25.4 * 96);
  ctx.save(); ctx.scale(scale, scale);
  const left = 14 / 25.4 * 96;
  const width = 182 / 25.4 * 96;
  let y = 12 / 25.4 * 96;
  drawLogo(ctx, left, y);
  ctx.font = "500 12.5px Arial, sans-serif";
  const releaseLabel = "Date of release: ";
  const releaseWidth = ctx.measureText(releaseLabel).width;
  drawPageText(ctx, releaseLabel, left + width - releaseWidth - ctx.measureText(issued).width, y, 12.5, 500, "#374151");
  drawPageText(ctx, issued, left + width, y, 12.5, 600, "#030712", Infinity, "right");
  drawPageText(ctx, challan.challan_no, left + width, y + 20, 12.5, 500, "#111827", Infinity, "right");
  drawPageText(ctx, "Page 1 of 4", left + width, y + 40, 13.5, 500, "#030712", Infinity, "right");
  y += 62 + 20;
  const title = "Safety Warning for MMCL employees";
  ctx.font = "700 17px Arial, sans-serif";
  const titleWidth = ctx.measureText(title).width;
  drawPageText(ctx, title, left + width / 2, y, 17, 700, "#030712", Infinity, "center");
  ctx.strokeStyle = "#030712"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(left + (width - titleWidth) / 2, y + 22); ctx.lineTo(left + (width + titleWidth) / 2, y + 22); ctx.stroke();
  y += 24.65 + 24;

  drawPageField(ctx, left, y, width, "Name of MMCL employee:", challan.employee_name);
  y += 24 + 16;
  const gapTwo = 32;
  const colTwo = (width - gapTwo) / 2;
  drawPageField(ctx, left, y, colTwo, "Employee ID:", challan.employee_id);
  drawPageField(ctx, left + colTwo + gapTwo, y, colTwo, "Department:", challan.department);
  y += 24 + 16;
  const gapThree = 24;
  const colThree = (width - gapThree * 2) / 3;
  drawPageField(ctx, left, y, colThree, "Location:", challan.location);
  drawPageField(ctx, left + colThree + gapThree, y, colThree, "Date:", incident);
  drawPageField(ctx, left + (colThree + gapThree) * 2, y, colThree, "Time:", time);
  y += 24 + 24;

  drawPageText(ctx, "Violation Type:", left, y, 13.5, 500);
  y += 19.6 + 12;
  const ids = ["ppes", "work-permit", "safety-belt", "scaffold", "crane", "electrical-safety", "gas-cylinder", "power-tools", "smoking", "housekeeping", "unsafe-act", "hygiene", "emergency-exit", "vehicle-safety"];
  const options = ids.map((id) => violationTypes.find((item) => item.id === id)).filter((item): item is (typeof violationTypes)[number] => Boolean(item));
  const isAdditional = !ids.includes(challan.violation_id);
  const cardWidth = (width - 28) / 3;
  const cardHeight = 32;
  const drawCard = (index: number, label: string, checked: boolean) => {
    const col = index % 3; const row = Math.floor(index / 3);
    const x = left + col * (cardWidth + 14); const top = y + row * (cardHeight + 10);
    ctx.strokeStyle = "#374151"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(x, top, cardWidth, cardHeight, 3); ctx.stroke();
    const box = 22; const bx = x + cardWidth - 8 - box; const by = top + (cardHeight - box) / 2;
    ctx.strokeRect(bx, by, box, box);
    drawPageText(ctx, label, x + 8, top + 9, 12.5, 500, "#1f2937", bx - x - 16);
    if (checked) drawPageText(ctx, "✓", bx + box / 2, by + 2, 14, 700, "#111827", box, "center");
  };
  options.forEach((item, index) => drawCard(index, item.label, challan.violation_id === item.id));
  if (isAdditional) drawCard(14, challan.violation_type, true);
  y += 5 * cardHeight + 4 * 10 + 24;

  const sectionLabel = (label: string, top: number) => drawPageText(ctx, label, left, top, 13.5, 500, "#111827");
  sectionLabel("Detail of HSE violation:", y);
  y += 19.6 + 4 + 6;
  y += drawRuledBlock(ctx, challan.violation_detail, left, y, width) + 20;
  sectionLabel("HSE comments:", y);
  y += 19.6 + 4 + 6;
  y += drawRuledBlock(ctx, challan.hse_comments, left, y, width) + 24;

  drawPageField(ctx, left, y, colTwo, "Warning category:", warning);
  drawPageField(ctx, left + colTwo + gapTwo, y, colTwo, "Penalty charged:", penalty);
  y += 24 + 16;
  drawPageField(ctx, left, y, colTwo, "Safety supervisor name:", challan.supervisor_name);
  drawPageField(ctx, left + colTwo + gapTwo, y, colTwo, "Safety supervisor sign:", "");
  y += 24 + 16;
  drawPageField(ctx, left, y, colTwo, "Area Incharge:", challan.area_incharge);
  y += 24 + 24;
  ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(left, y + 8); ctx.lineTo(left + width, y + 8); ctx.stroke();
  const submitted = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(challan.created_at)).replace(" ", "-").replace(" ", "-");
  const submittedTime = new Intl.DateTimeFormat("en-PK", { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(challan.created_at));
  drawPageText(ctx, `Submitted by ${submittedBy} (${submittedById}) · ${submitted}, ${submittedTime}`, left, y + 24, 12, 400, "#4b5563", width);
  ctx.restore();
}

function drawSchedulePage(ctx: CanvasRenderingContext2D, page: number) {
  const scale = ctx.canvas.width / (210 / 25.4 * 96);
  ctx.save(); ctx.scale(scale, scale);
  const left = 16 / 25.4 * 96; const right = 16 / 25.4 * 96;
  const width = 793.7 - left - right;
  let y = 15 / 25.4 * 96;
  drawLogo(ctx, left, y);
  const metaX=left+width;
  drawPageText(ctx,"Date of release: 26 Mar 2026",metaX,y,11.5,500,"#374151",Infinity,"right");
  drawPageText(ctx,"Issue-01",metaX,y+17.5,11.5,500,"#374151",Infinity,"right");
  drawPageText(ctx,`Page ${page} of 4`,metaX,y+35,12,600,"#111827",Infinity,"right");
  y += 52 + 18;
  drawPageText(ctx,"Safety Violation & Penalty Schedule",left+width/2,y+4,15.5,700,"#111827",Infinity,"center");
  ctx.font="700 15.5px Arial,sans-serif";const titleWidth=ctx.measureText("Safety Violation & Penalty Schedule").width;ctx.strokeStyle="#111827";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left+(width-titleWidth)/2,y+24);ctx.lineTo(left+(width+titleWidth)/2,y+24);ctx.stroke();
  y += 4 + 22 + 22;
  const columns=[44,width-44-96-110-138,96,110,138];
  const headers=["S.\nNo","Safety Violation Type","1st\nwarning","Penalty\nagainst 2nd\nwarning","3rd\nWarning"];
  const headerFont=11.5,lineH=16.7,headPad=10;
  const headerHeight=3*lineH+headPad*2;
  let x=left;
  for(let i=0;i<columns.length;i++){ctx.fillStyle="#f8fafc";ctx.fillRect(x,y,columns[i],headerHeight);ctx.strokeStyle="#9ca3af";ctx.lineWidth=1;ctx.strokeRect(x,y,columns[i],headerHeight);const ls=headers[i].split("\n");ls.forEach((t,j)=>drawPageText(ctx,t,x+columns[i]/2,y+headPad+j*lineH,headerFont,700,"#111827",columns[i]-12,"center"));x+=columns[i];}
  y += headerHeight;
  const rows=rowsForSchedulePage(page);
  for(const row of rows){
    ctx.font="400 11.4px Arial,sans-serif";
    const desc=row.details?.map((part)=>`${part.label}${part.text}`).join("\n")||row.description;
    const descWidth=columns[1]-22;
    const descLines=desc.split("\n").flatMap((part)=>wrapWords(ctx,part,descWidth));
    const warn1=["Only","written","warning"];
    ctx.font="400 10.9px Arial,sans-serif";
    const thirdLines=wrapWords(ctx,"one day will be off or action will be taken as per the situation",columns[4]-22);
    const rowHeight=Math.max(descLines.length*16.53+20,warn1.length*16.53+20,16.53+20,thirdLines.length*15.26+20);
    const contents=[String(row.number),descLines.join("\n"),warn1.join("\n"),`PKR ${row.penalty}/-`,thirdLines.join("\n")];
    x=left;
    for(let i=0;i<columns.length;i++){
      ctx.strokeStyle="#9ca3af";ctx.lineWidth=1;ctx.strokeRect(x,y,columns[i],rowHeight);
      const fontSize=i===4?10.9:11.4;ctx.font=`${i===2||i===0?500:400} ${fontSize}px Arial,sans-serif`;
      const ls=contents[i].split("\n");const rowLineHeight=fontSize*(i===4?1.4:1.45);const textHeight=ls.length*rowLineHeight;const startY=y+(rowHeight-textHeight)/2;
      for(let j=0;j<ls.length;j++){
        const center=i===0||i===2||i===3||i===4;const tx=center?x+columns[i]/2:x+(i===1?11:0);
        drawPageText(ctx,ls[j],tx,startY+j*rowLineHeight,fontSize,i===3?700:(i===0||i===2?600:400),"#111827",columns[i]-(center?12:22),center?"center":"left");
      }
      x+=columns[i];
    }
    y+=rowHeight;
  }
  const footerY=1122.5-14/25.4*96-24-10-13;
  ctx.strokeStyle="#e5e7eb";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left,footerY);ctx.lineTo(left+width,footerY);ctx.stroke();
  drawPageText(ctx,`Master Motor Corporation Limited · HSE Department · Controlled Document (Page ${page} of 4)`,left,footerY+10,10.5,400,"#6b7280",width);
  ctx.restore();
}

function canvasJpeg(canvas: HTMLCanvasElement) {
  return new Promise<Uint8Array>((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) return reject(new Error("Could not create the PDF image."));
      resolve(new Uint8Array(await blob.arrayBuffer()));
    }, "image/jpeg", 0.92);
  });
}

export function makePdf(images: Uint8Array[]) {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [encoder.encode("%PDF-1.4\n")];
  const offsets = [0];
  let length = chunks[0].length;
  const add = (chunk: Uint8Array) => { chunks.push(chunk); length += chunk.length; };
  const addText = (value: string) => add(encoder.encode(value));
  const objects: Array<{ id: number; body: string; stream?: Uint8Array }> = [];
  const pageIds = images.map((_, index) => 3 + index * 3);
  objects.push({ id: 1, body: `<< /Type /Catalog /Pages 2 0 R >>` });
  objects.push({ id: 2, body: `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${images.length} >>` });
  images.forEach((image, index) => {
    const pageId = pageIds[index];
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const mediaWidth = 595.276;
    const mediaHeight = 841.89;
    const stream = encoder.encode(`q\n${mediaWidth} 0 0 ${mediaHeight} 0 0 cm\n/Im0 Do\nQ\n`);
    objects.push({ id: pageId, body: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${mediaWidth} ${mediaHeight}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>` });
    objects.push({ id: contentId, body: `<< /Length ${stream.length} >>`, stream });
    objects.push({ id: imageId, body: `<< /Type /XObject /Subtype /Image /Width ${pageWidth} /Height ${firstPageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>`, stream: image });
  });
  for (const object of objects) {
    offsets[object.id] = length;
    if (object.stream) {
      addText(`${object.id} 0 obj\n${object.body}\nstream\n`);
      add(object.stream);
      addText("\nendstream\nendobj\n");
    } else {
      addText(`${object.id} 0 obj\n${object.body}\nendobj\n`);
    }
  }
  const xrefOffset = length;
  addText(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  for (let id = 1; id <= objects.length; id++) addText(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  addText(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
  const parts: BlobPart[] = chunks.map((chunk) => {
    const copy = new Uint8Array(chunk.byteLength);
    copy.set(chunk);
    return copy.buffer;
  });
  return new Blob(parts, { type: "application/pdf" });
}

async function prepareChallanPdf(challan: ChallanPdfData, submittedBy: string, submittedById: string) {
  const images: Uint8Array[] = [];
  for (let page = 1; page <= 4; page++) {
    const { canvas, context } = loadPageCanvas();
    if (page === 1) drawChallan(context, challan, submittedBy, submittedById);
    else drawSchedulePage(context, page);
    images.push(await canvasJpeg(canvas));
  }
  return makePdf(images);
}

export async function downloadChallanPdf(challan: ChallanPdfData, submittedBy: string, submittedById: string) {
  const url = URL.createObjectURL(await prepareChallanPdf(challan, submittedBy, submittedById));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${challan.challan_no}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function printChallanPdf(challan: ChallanPdfData, submittedBy: string, submittedById: string) {
  const printWindow = window.open("about:blank", "_blank");
  if (!printWindow) throw new Error("Allow pop-ups to open the print dialog.");
  const url = URL.createObjectURL(await prepareChallanPdf(challan, submittedBy, submittedById));
  printWindow.addEventListener("load", () => window.setTimeout(() => { printWindow.focus(); printWindow.print(); }, 500), { once: true });
  printWindow.location.href = url;
  window.setTimeout(() => URL.revokeObjectURL(url), 120_000);
}

