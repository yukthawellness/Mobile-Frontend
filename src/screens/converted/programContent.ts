import { colors } from "../../colors";

export type ProgramIconKey = "flower2" | "droplet" | "flame" | "shield" | "star" | "leaf";

export type ProgramExperience = {
  title: string;
  tone: string;
  icon: ProgramIconKey;
  focus: string;
  today: string[];
  trackers: string[];
  labs: string[];
  milestones: [string, string][];
  safety: string;
  idealFor: string[];
  outcomes: string[];
};

export const programCopy: Record<string, ProgramExperience> = {
  pcos: {
    title: "PCOS Health",
    tone: "#A43D65",
    icon: "flower2",
    focus: "Cycle, hormonal, metabolic and fertility-aware wellness",
    today: ["Log cycle or symptoms", "Choose a protein- and fibre-rich meal", "Complete gentle movement or strength training"],
    trackers: ["Cycle & period log", "Acne, cravings & hair changes", "Mood, sleep & energy", "Weight & waist trend"],
    labs: ["HbA1c & fasting insulin", "Thyroid profile", "Testosterone & DHEA-S", "Vitamin D & B12"],
    milestones: [["1 month", "Establish cycle, symptom, nutrition and sleep baselines."], ["3 months", "Review trends and refine nutrition, activity and clinical priorities."], ["6 months", "Reassess symptoms, sustainable habits and clinician-recommended tests."]],
    safety: "Cycle patterns and phenotype labels are educational. Pregnancy, fertility and medication guidance require a qualified clinician.",
    idealFor: ["Irregular or missed periods", "Acne, hair fall or excess hair growth", "PCOS-related weight changes", "Fertility planning support"],
    outcomes: ["More predictable cycle tracking", "Nutrition and habits suited to your symptoms", "A clearer picture to bring to your clinician"]
  },
  diabetes: {
    title: "Diabetes Care",
    tone: "#247A87",
    icon: "droplet",
    focus: "Glucose-aware nutrition, monitoring and complication prevention",
    today: ["Log fasting or post-meal glucose", "Pair carbohydrates with protein or fibre", "Walk gently after a meal if clinically appropriate"],
    trackers: ["Glucose & meal context", "Medication adherence", "Activity & sleep", "Foot-care check"],
    labs: ["HbA1c", "Kidney function & urine microalbumin", "Lipid profile", "Eye and foot screening"],
    milestones: [["1 month", "Build a reliable glucose, meal and medication baseline."], ["3 months", "Review glucose patterns and clinician-set targets."], ["6 months", "Reassess HbA1c and preventive screening priorities."]],
    safety: "Do not change insulin or medication from app guidance. Severe low or high glucose symptoms require urgent medical care.",
    idealFor: ["Type 2 diabetes or prediabetes", "Insulin resistance", "CGM or glucometer users", "Post-meal glucose spikes"],
    outcomes: ["Steadier glucose patterns", "Meal and medication routines that fit your day", "Preventive screening kept on schedule"]
  },
  metabolic: {
    title: "Metabolic Reset",
    tone: "#B17424",
    icon: "flame",
    focus: "Sustainable weight, waist, liver and insulin-resistance support",
    today: ["Meet your protein and fibre target", "Add a post-meal walk", "Protect your sleep window"],
    trackers: ["Weekly weight & waist", "Meal timing & cravings", "Strength, steps & recovery", "Sleep & stress"],
    labs: ["HbA1c & fasting glucose", "Fasting insulin", "Lipid profile", "Liver function"],
    milestones: [["1 month", "Create repeatable meals, movement and sleep routines."], ["3 months", "Review weight, waist, energy and metabolic trends."], ["6 months", "Consolidate habits and reassess liver and metabolic markers."]],
    safety: "Use weekly trends rather than daily weight changes. Rapid or unexplained weight change needs clinical review.",
    idealFor: ["Sustainable weight or waist changes", "Fatty liver or insulin resistance", "Frequent cravings or late-night eating", "Low energy tied to metabolism"],
    outcomes: ["Habits that hold up week to week", "Better energy and fewer cravings", "Liver and metabolic markers to discuss at review"]
  },
  autoimmune: {
    title: "Autoimmune Support",
    tone: "#5865A8",
    icon: "shield",
    focus: "Flare-aware symptom, energy and inflammation support",
    today: ["Record pain, fatigue and digestion", "Choose an energy-appropriate activity", "Note possible flare triggers without restricting food unnecessarily"],
    trackers: ["Flare & symptom diary", "Pain, fatigue & digestion", "Medication adherence", "Sleep, stress & activity"],
    labs: ["Clinician-selected biomarkers", "Vitamin D & B12", "Inflammation markers", "Medication monitoring tests"],
    milestones: [["1 month", "Establish an individual symptom and energy baseline."], ["3 months", "Review possible patterns with the treating clinician."], ["6 months", "Build a longitudinal flare and recovery summary."]],
    safety: "Never stop prescribed medication because of a symptom correlation or AI suggestion. Flare management remains clinician-led.",
    idealFor: ["A diagnosed autoimmune condition", "Unpredictable flares", "Chronic fatigue or joint pain", "Wanting a symptom log for clinic visits"],
    outcomes: ["A clearer flare and symptom timeline", "Anti-inflammatory habits that fit your routine", "Better-prepared clinician conversations"]
  },
  beauty: {
    title: "Skin & Hair Wellness",
    tone: "#9B3C73",
    icon: "star",
    focus: "Skin, hair, nutrition and routine consistency",
    today: ["Complete your morning or evening routine", "Log skin or hair concerns", "Meet hydration and protein goals"],
    trackers: ["Acne & pigmentation", "Hair fall & scalp health", "Routine adherence", "Cycle, sleep & stress context"],
    labs: ["Vitamin D & B12", "Iron studies when advised", "Thyroid profile", "Hormonal tests when advised"],
    milestones: [["1 month", "Build a consistent routine and concern baseline."], ["3 months", "Compare trends using consistent observations or photos."], ["6 months", "Review sustainable progress and specialist needs."]],
    safety: "Results vary and cosmetic claims are not guaranteed. Persistent, painful or rapidly changing concerns need dermatology review.",
    idealFor: ["Persistent acne or pigmentation", "Hair fall or scalp concerns", "Wanting a consistent routine", "Hormone-linked skin or hair changes"],
    outcomes: ["A routine you can actually stick to", "Trends you can compare over time", "Clearer signals for when to see a dermatologist"]
  },
  wellness: {
    title: "Everyday Wellness",
    tone: colors.primary,
    icon: "leaf",
    focus: "Energy, sleep, nutrition, movement and preventive health",
    today: ["Complete one nutrition goal", "Move in a way that suits your energy", "Protect your sleep and recovery routine"],
    trackers: ["Energy & mood", "Meals & hydration", "Movement", "Sleep & stress"],
    labs: ["Preventive screening by age and history", "Vitamin levels when indicated", "Metabolic screening", "Clinician-recommended tests"],
    milestones: [["1 month", "Build a consistent daily wellness baseline."], ["3 months", "Review energy, sleep and activity trends."], ["6 months", "Reassess goals and preventive-health priorities."]],
    safety: "Wellness guidance is educational and does not replace individualized medical assessment.",
    idealFor: ["General health and preventive care", "Improving energy and sleep", "Building sustainable habits", "No specific condition to focus on yet"],
    outcomes: ["More consistent energy and sleep", "Simple, repeatable daily habits", "A baseline for future preventive screening"]
  }
};

programCopy.metabolic_reset = programCopy.metabolic;
