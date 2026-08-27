// Static, per-program content for the enriched condition dashboards. Deterministic and
// educational — the AI/model layer (when live) overrides the numbers via AnalysisResult.

export type NutritionPrescription = {
  calories: number;
  macros: { protein: number; carbs: number; fat: number };
  prioritise: string[];
  limit: string[];
};

export type DashboardProgramContent = {
  twinName: string;
  twinPitch: string;
  nutrition: NutritionPrescription;
  focusBiomarkers: string[];
  lifestyleFocus: string;
  predictedOutcomes: string[];
};

const WELLNESS: DashboardProgramContent = {
  twinName: "Wellness Twin AI™",
  twinPitch: "A living model of your energy, sleep, stress and nutrition that learns your patterns and predicts where small changes compound.",
  nutrition: { calories: 1900, macros: { protein: 95, carbs: 200, fat: 63 }, prioritise: ["Protein at every meal", "Vegetables & fruit (5+ servings)", "Whole grains", "Water 2–3 L"], limit: ["Sugary drinks", "Ultra-processed snacks", "Late-night eating"] },
  focusBiomarkers: ["HbA1c", "Vitamin D", "Vitamin B12", "Lipid Profile", "TSH"],
  lifestyleFocus: "Consistency: same sleep-wake window, daily movement, one stress-down ritual.",
  predictedOutcomes: ["Steadier daytime energy in 2–4 weeks", "Better sleep quality within a month", "Improved lipid and glucose markers by 90 days"]
};

export const dashboardContent: Record<string, DashboardProgramContent> = {
  wellness: WELLNESS,
  beauty: {
    twinName: "Radiance Twin AI™",
    twinPitch: "Connects your skin, hair, gut and sleep signals to predict which nutrition and routine changes move the needle on radiance.",
    nutrition: { calories: 1850, macros: { protein: 90, carbs: 195, fat: 62 }, prioritise: ["Omega-3 foods", "Vitamin C & antioxidants", "Collagen-supporting protein", "Hydration 2.5 L"], limit: ["High-glycaemic sweets", "Excess dairy if reactive", "Alcohol"] },
    focusBiomarkers: ["Ferritin", "Vitamin D", "Vitamin B12", "TSH", "HbA1c"],
    lifestyleFocus: "Sleep 7–8 h, sun protection, and a consistent evening barrier routine.",
    predictedOutcomes: ["Reduced breakouts within 4–6 weeks", "Less hair shedding by 8–12 weeks", "More even skin tone by 90 days"]
  },
  pcos: {
    twinName: "Hormonal Twin AI™",
    twinPitch: "Models the insulin–androgen–cycle loop that drives PCOS so you can see which lever — nutrition, movement, sleep — matters most this month.",
    nutrition: { calories: 1750, macros: { protein: 110, carbs: 150, fat: 65 }, prioritise: ["Protein-first meals (25–35 g)", "Low-GI carbs with fibre", "Anti-inflammatory fats", "Spearmint / cinnamon"], limit: ["Refined carbs & sugar", "Sugary beverages", "Long fasting windows"] },
    focusBiomarkers: ["Fasting Insulin", "HbA1c", "Testosterone", "DHEA-S", "TSH", "Vitamin D"],
    lifestyleFocus: "Strength training 2–3×/week, 7–8 h sleep, and post-meal walks to blunt glucose.",
    predictedOutcomes: ["More regular cycles within 3 months", "Lower cravings and steadier energy in weeks", "Improved insulin markers by 90 days"]
  },
  diabetes: {
    twinName: "Metabolic Twin AI™",
    twinPitch: "A continuous model of your glucose response to food, movement and sleep — surfacing the highest-impact change for time-in-range.",
    nutrition: { calories: 1800, macros: { protein: 105, carbs: 160, fat: 62 }, prioritise: ["Non-starchy vegetables", "Protein & healthy fat with every meal", "Carbs paired with fibre", "Post-meal walks"], limit: ["Sugary drinks & juices", "White rice/bread in isolation", "Large late dinners"] },
    focusBiomarkers: ["HbA1c", "Fasting Blood Glucose", "Fasting Insulin", "Lipid Profile", "Kidney Function Tests", "Urine Microalbumin"],
    lifestyleFocus: "10–15 min walk after each main meal, earlier dinner, and 7+ h sleep.",
    predictedOutcomes: ["Lower post-meal spikes within 2 weeks", "HbA1c improvement by 60–90 days", "Better fasting glucose with consistent routine"]
  },
  metabolic: {
    twinName: "Metabolic Twin AI™",
    twinPitch: "Links visceral fat, liver health, sleep and post-meal glucose into one predictive model of your metabolic trajectory.",
    nutrition: { calories: 1700, macros: { protein: 115, carbs: 145, fat: 60 }, prioritise: ["High-protein, high-fibre meals", "Whole-food carbs", "Olive oil, nuts, seeds", "12-hour overnight fast"], limit: ["Fructose-heavy drinks", "Fried & ultra-processed food", "Alcohol"] },
    focusBiomarkers: ["Fasting Insulin", "HbA1c", "Triglycerides", "Liver Function Test", "hs-CRP (Inflammation Marker)"],
    lifestyleFocus: "Resistance training 3×/week, 8–10k steps, and a consistent sleep window.",
    predictedOutcomes: ["2–4% body-weight change in 8 weeks with adherence", "Lower triglycerides and ALT by 90 days", "Reduced waist circumference over 3–6 months"]
  },
  autoimmune: {
    twinName: "Immune Twin AI™",
    twinPitch: "Correlates your flares with sleep, stress, food and infection signals to predict and pre-empt the next flare window.",
    nutrition: { calories: 1850, macros: { protein: 100, carbs: 190, fat: 65 }, prioritise: ["Colourful vegetables & berries", "Omega-3 rich fish", "Fermented foods for gut", "Turmeric, ginger, olive oil"], limit: ["Ultra-processed food", "Excess added sugar", "Known personal trigger foods", "Alcohol"] },
    focusBiomarkers: ["hs-CRP", "ESR", "Ferritin", "Vitamin D", "Vitamin B12", "Thyroid Antibodies (TPO)"],
    lifestyleFocus: "Protect sleep, pace activity to avoid post-exertional flares, and daily stress down-regulation.",
    predictedOutcomes: ["Fewer flare days within 8–12 weeks", "Lower CRP/ESR by 90 days", "Better energy and joint comfort with consistency"]
  }
};

export function contentFor(programKey: string): DashboardProgramContent {
  return dashboardContent[programKey] || (programKey === "metabolic_reset" ? dashboardContent.metabolic : WELLNESS);
}
