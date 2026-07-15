import { colors } from "../../theme";

export const programCopy: Record<string, { title: string; tone: string; metrics: [string, string, string][]; actions: string[] }> = {
  pcos: { title: "PCOS Reversal", tone: colors.primary, metrics: [["Cycle Day", "14", "of 28"], ["LH:FSH", "2.8", "elevated"], ["Insulin", "18", "uU/mL"], ["Vitamin D", "22", "ng/mL"]], actions: ["Low-GI breakfast", "Spearmint tea", "Strength training", "Cycle symptom log"] },
  metabolic: { title: "Metabolic Reset", tone: colors.gold, metrics: [["Weight", "79.4", "kg"], ["BMI", "28.1", "improving"], ["Visceral Fat", "9", "level"], ["Metabolic Age", "42", "yrs"]], actions: ["Warm water morning", "Protein first meals", "Post-lunch walk", "Sleep by 10 PM"] },
  diabetes: { title: "Diabetes Care", tone: colors.primary, metrics: [["HbA1c", "6.2", "%"], ["Fasting", "118", "mg/dL"], ["Avg CGM", "132", "mg/dL"], ["In Range", "68", "%"]], actions: ["12-min post meal walk", "Carb pairing", "CGM review", "Hydration check"] },
  autoimmune: { title: "Autoimmune Support", tone: colors.green, metrics: [["hsCRP", "4.8", "mg/L"], ["Vitamin D", "18", "ng/mL"], ["ESR", "28", "mm/hr"], ["Recovery", "68", "%"]], actions: ["Anti-inflammatory meals", "Digital detox", "Flare notes", "Breathwork"] },
  beauty: { title: "Radiance Profile", tone: colors.gold, metrics: [["Skin Age", "27", "yrs"], ["Hydration", "62", "%"], ["Luminosity", "78", "/100"], ["Barrier", "Good", "stable"]], actions: ["Vitamin C AM", "Ceramide PM", "Gua sha", "Hydration goal"] },
  wellness: { title: "Wellness Dashboard", tone: colors.primary, metrics: [["Score", "71", "/100"], ["Hormonal", "68", "focus"], ["Metabolic", "74", "good"], ["Mental", "79", "good"]], actions: ["Morning ritual", "Supplement stack", "Post-lunch walk", "Protein dinner"] }
};

programCopy.metabolic_reset = programCopy.metabolic;
