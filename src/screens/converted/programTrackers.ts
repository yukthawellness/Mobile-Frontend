export type TrackerMetric = { key: string; label: string; unit: string; min: number; max: number };
export type ProgramTrackerConfig = { title: string; prompt: string; categories: string[]; metrics: TrackerMetric[] };

export const programTrackers: Record<string, ProgramTrackerConfig> = {
  pcos: {
    title: "PCOS Daily Check-in",
    prompt: "Record cycle and symptom patterns without trying to diagnose their cause.",
    categories: ["Period or spotting", "Cramps", "Acne", "Hair fall", "Facial hair", "Cravings", "Bloating", "Mood changes", "Low energy"],
    metrics: [{ key: "cycleDay", label: "Cycle day", unit: "day", min: 1, max: 180 }]
  },
  diabetes: {
    title: "Diabetes Check-in",
    prompt: "Add glucose context, symptoms and medication adherence. Use clinician-set targets.",
    categories: ["Medication taken", "Increased thirst", "Frequent urination", "Low-glucose symptoms", "Blurred vision", "Tingling or numbness", "Foot concern"],
    metrics: [{ key: "glucoseMgDl", label: "Glucose", unit: "mg/dL", min: 20, max: 600 }]
  },
  metabolic: {
    title: "Metabolic Check-in",
    prompt: "Weekly measurements are usually more useful than reacting to daily weight changes.",
    categories: ["Cravings", "Late-night eating", "Bloating", "Low energy", "Poor sleep", "Strength session", "Post-meal walk"],
    metrics: [{ key: "weightKg", label: "Weight", unit: "kg", min: 20, max: 350 }, { key: "waistCm", label: "Waist", unit: "cm", min: 30, max: 250 }]
  },
  autoimmune: {
    title: "Flare & Recovery Check-in",
    prompt: "Track patterns for clinician review. Correlation does not prove a trigger.",
    categories: ["Joint pain", "Fatigue", "Digestive symptoms", "Skin changes", "Headache", "Poor sleep", "Medication taken", "Possible flare"],
    metrics: [{ key: "painScore", label: "Pain", unit: "/10", min: 0, max: 10 }, { key: "energyScore", label: "Energy", unit: "/10", min: 0, max: 10 }]
  },
  beauty: {
    title: "Skin & Hair Check-in",
    prompt: "Use consistent observations. Persistent or rapidly changing concerns need specialist review.",
    categories: ["Acne", "Pigmentation", "Dryness", "Oiliness", "Hair fall", "Dandruff", "Routine completed", "Scalp irritation"],
    metrics: [{ key: "concernSeverity", label: "Concern severity", unit: "/10", min: 0, max: 10 }]
  },
  wellness: {
    title: "Daily Wellness Check-in",
    prompt: "Capture a quick snapshot of energy, sleep, stress and daily habits.",
    categories: ["Good nutrition day", "Hydration goal", "Movement completed", "Poor sleep", "High stress", "Low energy", "Digestive discomfort"],
    metrics: [{ key: "energyScore", label: "Energy", unit: "/10", min: 0, max: 10 }, { key: "stressScore", label: "Stress", unit: "/10", min: 0, max: 10 }]
  }
};

programTrackers.metabolic_reset = programTrackers.metabolic;
