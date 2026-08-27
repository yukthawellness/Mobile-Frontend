// Educational reference ranges for the biomarkers Yuktha's panels report. Used to flag
// a value and show a one-line interpretation on the condition dashboards. Not diagnostic.

export type BiomarkerRange = {
  unit: string;
  low: number;
  high: number;
  optimalHigh?: number;
  category: "metabolic" | "hormonal" | "inflammation" | "nutrient" | "lipid" | "organ" | "blood";
  higherIsBetter?: boolean;
};

export const BIOMARKER_RANGES: Record<string, BiomarkerRange> = {
  "HbA1c": { unit: "%", low: 4, high: 5.7, category: "metabolic" },
  "Fasting Glucose": { unit: "mg/dL", low: 70, high: 100, category: "metabolic" },
  "Fasting Blood Glucose": { unit: "mg/dL", low: 70, high: 100, category: "metabolic" },
  "Fasting Sugar": { unit: "mg/dL", low: 70, high: 100, category: "metabolic" },
  "Postprandial Blood Glucose (PPBS)": { unit: "mg/dL", low: 70, high: 140, category: "metabolic" },
  "Fasting Insulin": { unit: "µIU/mL", low: 2, high: 12, category: "metabolic" },
  "HOMA-IR": { unit: "", low: 0.5, high: 2, category: "metabolic" },
  "Total Cholesterol": { unit: "mg/dL", low: 120, high: 200, category: "lipid" },
  "LDL": { unit: "mg/dL", low: 40, high: 100, category: "lipid" },
  "HDL": { unit: "mg/dL", low: 45, high: 90, category: "lipid", higherIsBetter: true },
  "Triglycerides": { unit: "mg/dL", low: 40, high: 150, category: "lipid" },
  "Lipid Profile": { unit: "mg/dL", low: 120, high: 200, category: "lipid" },
  "hs-CRP": { unit: "mg/L", low: 0, high: 1, optimalHigh: 3, category: "inflammation" },
  "hs-CRP (Inflammation Marker)": { unit: "mg/L", low: 0, high: 1, optimalHigh: 3, category: "inflammation" },
  "ESR": { unit: "mm/hr", low: 0, high: 20, category: "inflammation" },
  "ANA": { unit: "titre", low: 0, high: 1, category: "inflammation" },
  "Ferritin": { unit: "ng/mL", low: 30, high: 200, category: "nutrient" },
  "Vitamin D": { unit: "ng/mL", low: 30, high: 60, category: "nutrient", higherIsBetter: true },
  "Vitamin B12": { unit: "pg/mL", low: 300, high: 900, category: "nutrient", higherIsBetter: true },
  "TSH": { unit: "µIU/mL", low: 0.4, high: 4, category: "hormonal" },
  "Thyroid Profile": { unit: "µIU/mL", low: 0.4, high: 4, category: "hormonal" },
  "Thyroid Profile (TSH, T3, T4)": { unit: "µIU/mL", low: 0.4, high: 4, category: "hormonal" },
  "Thyroid Antibodies (TPO)": { unit: "IU/mL", low: 0, high: 34, category: "hormonal" },
  "Testosterone": { unit: "ng/dL", low: 15, high: 70, category: "hormonal" },
  "DHEA-S": { unit: "µg/dL", low: 35, high: 430, category: "hormonal" },
  "LH": { unit: "mIU/mL", low: 2, high: 12, category: "hormonal" },
  "FSH": { unit: "mIU/mL", low: 3, high: 12, category: "hormonal" },
  "AMH": { unit: "ng/mL", low: 1, high: 4, category: "hormonal" },
  "Liver Function Test": { unit: "U/L", low: 0, high: 40, category: "organ" },
  "Liver Function Tests": { unit: "U/L", low: 0, high: 40, category: "organ" },
  "ALT": { unit: "U/L", low: 0, high: 40, category: "organ" },
  "Kidney Function Tests": { unit: "mg/dL", low: 0.6, high: 1.3, category: "organ" },
  "Urine Microalbumin": { unit: "mg/g", low: 0, high: 30, category: "organ" },
  "Complete Blood Count": { unit: "g/dL", low: 12, high: 16, category: "blood" },
  "CBC": { unit: "g/dL", low: 12, high: 16, category: "blood" }
};

export type BiomarkerReading = {
  name: string;
  value: number | null;
  unit: string;
  flag: "low" | "normal" | "high" | "unknown";
  range: BiomarkerRange | null;
  interpretation: string;
};

export function interpretBiomarker(name: string, rawValue: unknown, unit?: string): BiomarkerReading {
  const range = BIOMARKER_RANGES[name] || null;
  const value = Number(rawValue);
  const numeric = Number.isFinite(value) ? value : null;
  if (!range || numeric == null) {
    return { name, value: numeric, unit: unit || range?.unit || "", flag: "unknown", range, interpretation: "Discuss this result with your clinician." };
  }
  let flag: BiomarkerReading["flag"] = "normal";
  if (numeric < range.low) flag = "low";
  else if (numeric > (range.optimalHigh ?? range.high)) flag = "high";
  else if (numeric > range.high) flag = range.optimalHigh ? "normal" : "high";

  const target = `${range.low}–${range.high} ${range.unit}`.trim();
  let interpretation: string;
  if (flag === "normal") interpretation = `Within the general target range (${target}).`;
  else if (flag === "low") interpretation = range.higherIsBetter ? `Below target (${target}) — worth raising with support.` : `Below the usual range (${target}).`;
  else interpretation = range.higherIsBetter ? `Above target (${target}).` : `Above the general target (${target}) — a priority to improve.`;

  return { name, value: numeric, unit: unit || range.unit, flag, range, interpretation };
}
