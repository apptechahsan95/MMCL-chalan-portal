export const violationTypes = [
  { id: "ppes", label: "PPEs", amount: 100, detail: "Working without PPEs (helmet, safety shoes, goggles, gloves, face shield or welding hood)." },
  { id: "work-permit", label: "Work Permit", amount: 100, detail: "Working without a valid work permit or not complying with PTW protocols." },
  { id: "safety-belt", label: "Safety Belt", amount: 300, detail: "Working at height above 1.8 metres without a certified safety belt or full body harness." },
  { id: "scaffold", label: "Scaffold", amount: 300, detail: "Scaffolding not meeting required standards, including unsecured planks or missing rails, bracing or base plates." },
  { id: "crane", label: "Crane", amount: 500, detail: "Crane documents, operator certification, inspection or lifting accessories are not compliant." },
  { id: "electrical-safety", label: "Electrical Safety", amount: 300, detail: "Unsafe electrical equipment, exposed wiring, missing earthing or cables in walkways." },
  { id: "gas-cylinder", label: "Gas Cylinder", amount: 300, detail: "Unsafe handling or storage of compressed gas cylinders, regulators, hoses or torches." },
  { id: "power-tools", label: "Power Tools", amount: 300, detail: "Use of grinders, cutting tools or power tools without guards, with loose clothing or expired disks." },
  { id: "smoking", label: "Smoking", amount: 500, detail: "Smoking in a non-designated area." },
  { id: "housekeeping", label: "Housekeeping", amount: 300, detail: "Poor 5S or housekeeping, trip hazards, obstructed walkways or dirty floors." },
  { id: "unsafe-act", label: "Unsafe Act/Condition", amount: 300, detail: "An unsafe act or condition that may cause an incident to people, property or the environment." },
  { id: "hygiene", label: "Hygiene", amount: 100, detail: "Unhygienic conditions in kitchen, washing area, canteen or toilets." },
  { id: "emergency-exit", label: "Emergency Exit", amount: 100, detail: "Blocking emergency exits or keeping emergency exit doors open." },
  { id: "vehicle-safety", label: "Vehicle Safety", amount: 100, detail: "Unsafe industrial vehicle driving, speeding or missing seat belts, horns, lights or visibility checks." },
  { id: "incident-reporting", label: "Incident Reporting", amount: 300, detail: "Failure to report a near miss or accident." },
  { id: "gutka-mawa", label: "Gutka / Mawa", amount: 500, detail: "Eating gutka or mawa at the workplace." },
] as const;

export type ViolationId = (typeof violationTypes)[number]["id"];

export function getViolation(id: string) {
  return violationTypes.find((item) => item.id === id);
}

export function formatPKR(amount: number) {
  return `PKR ${new Intl.NumberFormat("en-PK").format(amount)}/-`;
}
