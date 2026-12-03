export type SafetyScheduleRow = {
  number: number;
  description: string;
  details?: { label: string; text: string }[];
  penalty: number;
};

export const safetySchedule: SafetyScheduleRow[] = [
  { number: 1, description: "Working without PPEs (Helmet, Safety Shoes, Goggles, Gloves, Face Shield, Welding Hood, etc.)", penalty: 100 },
  { number: 2, description: "Working without valid work permit or non-compliance of PTW (Permit to Work) protocols", penalty: 100 },
  { number: 3, description: "Working at height above 1.8 meters without certified safety belt / seat belt (double lanyard full body harness)", penalty: 300 },
  { number: 4, description: "Scaffolding not meeting required standards (e.g., unsecured planks, missing top/mid rails, bracings, toe boards, base/sole plates)", penalty: 300 },
  {
    number: 5, description: "Crane safety requirements", penalty: 500,
    details: [
      { label: "Crane Documents:", text: " Valid third-party inspection certificate, Load test certificate of slings and shackles, Driver license," },
      { label: "Crane Operator:", text: " must be Trained, certified, medically fit, experienced." },
      { label: "Crane Inspection:", text: " Boom, wire ropes/slings, hook with safety latch, hydraulic system, tyres/outriggers, SWL mentioned, Limit switch, Horn, Alarm, Flash light, Load Indicator should be functional." },
      { label: "Lifting Accessories / Gears:", text: " Shackles, slings, hooks inspected, SWL mentioned" },
    ],
  },
  { number: 6, description: "Use of unsafe electrical equipment (naked wires, loose wirings, no earthing/grounding, cables in walkways)", penalty: 300 },
  { number: 7, description: "Unsafe handling/storage of compressed gas cylinders (upright position, flashback arrestors installed, regulators & hoses in good condition, gauges calibrated, cylinder fitness test, no tape/repair of hoses. No leakages are allowed in cylinders, regulators, torches and hoses.)", penalty: 300 },
  { number: 8, description: "Use of grinders, cutting tools or power tools without guards, with loose clothing, expired disks, or without PPE", penalty: 300 },
  { number: 9, description: "Smoking in non-designated areas", penalty: 500 },
  { number: 10, description: "Poor 5S / housekeeping (scrap not properly stored, slip/trip hazards, obstructed walkways, dirty floors)", penalty: 300 },
  { number: 11, description: "Any unsafe act/condition that may cause incident to humans, property, or environment", penalty: 300 },
  { number: 12, description: "Unhygienic conditions in kitchen, washing area, canteen, or toilets", penalty: 100 },
  { number: 13, description: "Blocking emergency exits or keeping emergency exit doors open", penalty: 100 },
  { number: 14, description: "Unsafe driving / over speeding of industrial vehicles inside yard: Seat belts use mandatory, speed limits as per yard standard, warning horns & lights functional, mirrors & visibility checks, pedestrian awareness maintained", penalty: 100 },
  { number: 15, description: "Any person who fails to report a near miss or accident will also be charged.", penalty: 300 },
  { number: 16, description: "Eating Gutka and Mawa is not allowed. Anyone found will be fined.", penalty: 500 },
];

export function rowsForSchedulePage(page: number) {
  if (page === 2) return safetySchedule.slice(0, 6);
  if (page === 3) return safetySchedule.slice(6, 14);
  return safetySchedule.slice(14);
}
