export type AssessmentValue = string | string[];

export type AssessmentQuestion = {
  id: string;
  label: string;
  type: "single" | "multi" | "number" | "text" | "scale" | "report";
  options?: string[];
  maxSelections?: number;
  optional?: boolean;
  unit?: string;
  min?: number;
  max?: number;
  showWhen?: { id: string; includes: string[] };
};

export type AssessmentSection = {
  id: string;
  title: string;
  description?: string;
  questions: AssessmentQuestion[];
};

export type AssessmentDefinition = {
  key: string;
  title: string;
  version: string;
  outputLabels: string[];
  sections: AssessmentSection[];
};

const single = (id: string, label: string, options: string[], optional = false): AssessmentQuestion => ({ id, label, type: "single", options, optional });
const multi = (id: string, label: string, options: string[], maxSelections?: number): AssessmentQuestion => ({ id, label, type: "multi", options, maxSelections });
const number = (id: string, label: string, unit?: string, optional = false, min?: number, max?: number): AssessmentQuestion => ({ id, label, type: "number", unit, optional, min, max });
const scale = (id: string, label: string, options: string[]): AssessmentQuestion => ({ id, label, type: "scale", options });
const report = (id: string): AssessmentQuestion => ({ id, label: "Upload blood reports if available", type: "report", optional: true });

const yesNo = ["Yes", "No", "Not sure"];
const none = (items: string[]) => [...items, "None"];
const devices = ["Smart Watch", "Smart Ring", "Fitness Band", "Continuous Glucose Monitor (CGM)", "None"];
const water = ["Less than 1 litre", "1–2 litres", "2–3 litres", "More than 3 litres"];
const sleep = ["Less than 5 hours", "5–6 hours", "7–8 hours", "More than 8 hours"];
const stress = ["Very Low", "Low", "Moderate", "High", "Very High"];
const frequency = ["Never", "Rarely", "Sometimes", "Often", "Almost Always"];

const onboarding: AssessmentDefinition = {
  key: "wellness",
  title: "Yuktha Health Assessment",
  version: "2026-07-23",
  outputLabels: ["Overall Wellness Score", "Metabolic Health Score", "Lifestyle Score", "Nutrition Score", "Mental Wellness Score"],
  sections: [
    { id: "about", title: "About You", questions: [
      number("age", "What is your age?", "years", false, 13, 100),
      single("gender", "What is your gender?", ["Male", "Female", "Other", "Prefer not to say"]),
      number("height", "Height", "cm", false, 80, 250),
      number("weight", "Weight", "kg", false, 20, 350),
      number("waist", "Waist circumference", "cm", true, 30, 250),
      single("occupation", "What is your occupation?", ["Student", "Office Job", "Homemaker", "Healthcare", "Business", "Other"])
    ]},
    { id: "goals", title: "Your Health Goals", description: "Select up to 5.", questions: [
      multi("goals", "What would you like to improve?", ["Lose Weight", "Manage Diabetes", "Improve PCOS Symptoms", "Improve Hormonal Balance", "Better Gut Health", "Improve Skin", "Improve Hair", "Increase Energy", "Better Sleep", "Reduce Stress", "Improve Fitness", "Improve Fertility", "Healthy Ageing", "Manage Autoimmune Condition", "General Wellness"], 5)
    ]},
    { id: "conditions", title: "Existing Medical Conditions", questions: [
      multi("conditions", "Have you been diagnosed with any of the following?", none(["Prediabetes", "Type 2 Diabetes", "PCOS", "Obesity", "Fatty Liver (NAFLD)", "High Blood Pressure", "High Cholesterol", "Thyroid Disorder", "Autoimmune Disease"]))
    ]},
    { id: "symptoms", title: "Symptoms", questions: [
      multi("symptoms", "Which symptoms do you experience regularly?", none(["Fatigue", "Weight Gain", "Difficulty Losing Weight", "Acne", "Hair Loss", "Excess Facial Hair", "Irregular Periods", "Bloating", "Brain Fog", "Sugar Cravings", "Low Energy", "Joint Pain", "Poor Sleep", "Anxiety", "Mood Swings", "Frequent Headaches", "Digestive Issues", "Dry Skin", "Skin Darkening (Neck/Armpits)", "Hair Thinning"]))
    ]},
    { id: "lifestyle", title: "Lifestyle", questions: [
      single("activity", "Activity level", ["Sedentary", "Lightly Active", "Moderately Active", "Very Active"]),
      single("exercise", "Exercise frequency", ["Never", "1–2 Days", "3–5 Days", "Daily"]),
      single("sleep", "Average sleep", ["Less than 5 hours", "5–6 hours", "7–8 hours", "More than 8 hours"]),
      scale("stress", "Stress level", ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"])
    ]},
    { id: "eating", title: "Eating Habits", questions: [
      single("meals", "Meals per day", ["1", "2", "3", "More than 3"]),
      single("water", "Water intake", water),
      single("sugary_food", "Sugary food consumption", ["Never", "Rarely", "1–2 times/week", "3–5 times/week", "Daily"]),
      single("soft_drinks", "Soft drinks", frequency),
      single("alcohol", "Alcohol", frequency),
      single("smoking", "Smoking", ["Never", "Former smoker", "Occasionally", "Daily"]),
      single("late_eating", "Late-night eating", frequency),
      single("produce", "Fruits and vegetables", ["0–1 servings/day", "2–3 servings/day", "4–5 servings/day", "More than 5/day"]),
      single("protein", "Protein intake", ["At most one meal/day", "1–2 meals/day", "Most meals", "Not sure"])
    ]},
    { id: "women", title: "Women’s Health", description: "Shown only when applicable.", questions: [
      single("cycles_regular", "Are your menstrual cycles regular?", yesNo),
      single("pcos_diagnosed", "Are you diagnosed with PCOS?", yesNo),
      single("planning_pregnancy", "Planning pregnancy?", yesNo),
      single("current_pregnancy", "Current pregnancy?", yesNo),
      multi("menstrual_symptoms", "Menstrual symptoms", none(["Painful periods", "Heavy flow", "Irregular cycles", "Missed periods", "Spotting", "Mood changes"]))
    ].map(question => ({ ...question, showWhen: { id: "gender", includes: ["Female"] } }))},
    { id: "reports", title: "Blood Reports", questions: [
      multi("blood_tests", "Completed in the last year", none(["HbA1c", "Fasting Sugar", "Lipid Profile", "Liver Function Test", "Vitamin D", "Vitamin B12", "Thyroid Profile", "Hormonal Profile"])),
      report("report_upload")
    ]},
    { id: "medications", title: "Medications", questions: [
      multi("medications", "Are you taking medications for:", none(["Diabetes", "Thyroid", "Blood Pressure", "Cholesterol", "PCOS", "Autoimmune Disease", "Weight Loss"]))
    ]},
    { id: "mental", title: "Mental Wellness", description: "Over the last two weeks: 1 is Very Poor and 5 is Excellent.", questions: [
      scale("mental_stress", "Stress", ["1", "2", "3", "4", "5"]),
      scale("anxiety", "Anxiety", ["1", "2", "3", "4", "5"]),
      scale("mood", "Mood", ["1", "2", "3", "4", "5"]),
      scale("motivation", "Motivation", ["1", "2", "3", "4", "5"]),
      scale("sleep_quality", "Sleep quality", ["1", "2", "3", "4", "5"])
    ]},
    { id: "beauty", title: "Beauty & Skin", questions: [
      multi("beauty_concerns", "Which concerns do you have?", none(["Acne", "Pigmentation", "Hair Fall", "Dandruff", "Premature Grey Hair", "Dry Skin", "Oily Skin"]))
    ]},
    { id: "wearables", title: "Wearables", questions: [multi("wearables", "Do you use any health tracking devices?", devices)]},
    { id: "readiness", title: "AI Readiness", questions: [
      single("commitment", "How committed are you to improving your health?", ["Just Exploring", "Somewhat Motivated", "Highly Motivated", "Ready to Start Today"])
    ]}
  ]
};

const pcos: AssessmentDefinition = {
  key: "pcos",
  title: "PCOS Assessment",
  version: "2026-07-23",
  outputLabels: ["PCOS Health Score", "Hormonal Health Score", "Metabolic Health Score", "Lifestyle Score", "Nutrition Score", "Stress & Sleep Score", "Ayurvedic Dosha Profile"],
  sections: [
    ...onboarding.sections.slice(0, 2),
    { id: "menstrual", title: "Menstrual Health", questions: [
      single("cycle_regularity", "How regular are your menstrual cycles?", ["Very regular (21–35 days)", "Occasionally irregular", "Frequently irregular", "Rarely have periods"]),
      single("cycle_length", "Average cycle length", ["Less than 21 days", "21–35 days", "36–60 days", "More than 60 days"]),
      single("flow", "How heavy is your menstrual flow?", ["Light", "Moderate", "Heavy"]),
      single("painful_periods", "Do you experience painful periods?", ["Never", "Occasionally", "Frequently", "Always"])
    ]},
    { id: "symptoms", title: "Symptoms", questions: [multi("symptoms", "Which symptoms do you currently experience?", none(["Acne", "Hair thinning", "Excess facial/body hair", "Weight gain", "Difficulty losing weight", "Mood swings", "Anxiety", "Depression", "Fatigue", "Bloating", "Sugar cravings", "Skin darkening (neck/armpits)", "Sleep issues", "Headaches"]))]},
    { id: "metabolic", title: "Metabolic Health", questions: [multi("conditions", "Have you ever been diagnosed with:", none(["Prediabetes", "Type 2 Diabetes", "Insulin Resistance", "High Cholesterol", "Fatty Liver (NAFLD)", "High Blood Pressure"]))]},
    { id: "lifestyle", title: "Lifestyle", questions: [
      single("exercise", "Days of exercise per week", ["Never", "1–2 days", "3–4 days", "5+ days"]),
      single("sleep", "Average sleep per night", sleep),
      single("stress", "How would you rate your stress?", stress)
    ]},
    { id: "nutrition", title: "Nutrition", questions: [
      single("eating_pattern", "Which best describes your eating habits?", ["Mostly home-cooked meals", "Mix of home and restaurant food", "Mostly restaurant/processed foods"]),
      single("sugar", "How often do you consume sugary foods?", ["Rarely", "1–2 times/week", "3–5 times/week", "Daily"]),
      single("water", "Water intake", water)
    ]},
    { id: "history", title: "Medical History", questions: [multi("medications", "Current medications or supplements", none(["Metformin", "Oral contraceptive pills", "Myo-Inositol", "Thyroid medication", "Fertility medications", "Anti-androgen medications"]))]},
    { id: "reports", title: "Blood Reports", questions: [
      multi("blood_tests", "Tests completed in the last 6 months", none(["HbA1c", "Fasting Glucose", "Fasting Insulin", "Lipid Profile", "Vitamin D", "Vitamin B12", "Thyroid Profile (TSH, T3, T4)", "Testosterone", "DHEA-S", "LH", "FSH", "AMH"])),
      report("report_upload")
    ]},
    { id: "goals", title: "Goals", description: "Select up to 3.", questions: [multi("pcos_goals", "What are your primary goals?", ["Regulate menstrual cycles", "Lose weight", "Improve insulin sensitivity", "Reduce acne", "Reduce facial hair", "Improve fertility", "Improve energy levels", "Reduce cravings", "Better sleep", "Reduce stress", "Improve skin health", "Improve hair growth"], 3)]},
    { id: "mental", title: "Mental Well-being", description: "Over the past two weeks.", questions: [
      scale("anxious", "How often have you felt anxious?", frequency),
      scale("overwhelmed", "How often have you felt overwhelmed?", frequency),
      scale("motivation", "How motivated are you to make lifestyle changes?", frequency),
      scale("confidence", "How confident are you that you can follow a personalized plan?", frequency)
    ]},
    { id: "wearables", title: "Wearables & Tracking", questions: [multi("wearables", "Health tracking devices", devices)]},
    { id: "ayurvedic", title: "Ayurvedic Assessment", questions: [multi("ayurvedic_patterns", "Which statements describe you?", ["I tend to gain weight easily.", "I often feel warm or overheated.", "I have dry skin and feel cold easily.", "My digestion is generally strong.", "I often feel bloated or sluggish after meals.", "My energy levels fluctuate throughout the day."])]}
  ]
};

const diabetes: AssessmentDefinition = {
  key: "diabetes",
  title: "Diabetes Assessment",
  version: "2026-07-23",
  outputLabels: ["Diabetes Health Score", "Blood Sugar Control Score", "Metabolic Health Score", "Nutrition Score", "Lifestyle Score"],
  sections: [
    { id: "status", title: "Diabetes Status", questions: [
      single("diabetes_status", "Have you been diagnosed with diabetes?", ["Type 1 Diabetes", "Type 2 Diabetes", "Prediabetes", "Gestational Diabetes (during pregnancy)", "No", "Not Sure"]),
      single("diagnosed_when", "When were you diagnosed?", ["Less than 6 months ago", "6–12 months ago", "1–5 years ago", "More than 5 years ago", "Not applicable"]),
      single("hba1c", "Most recent HbA1c (optional)", ["Less than 5.7%", "5.7–6.4%", "6.5–7%", "Above 7%", "I don't know"], true)
    ]},
    { id: "symptoms", title: "Symptoms", questions: [multi("symptoms", "Symptoms experienced recently", none(["Increased thirst", "Frequent urination", "Increased hunger", "Unexplained weight loss", "Fatigue", "Blurred vision", "Slow wound healing", "Frequent infections", "Tingling or numbness in hands or feet", "Dry mouth"]))]},
    { id: "family", title: "Family History", questions: [single("family_history", "Do close family members have diabetes?", ["No", "Parent", "Sibling", "Grandparent", "Multiple family members", "Not sure"])]},
    { id: "weight", title: "Weight & Lifestyle", questions: [
      number("height", "Height", "cm", false, 80, 250), number("weight", "Current weight", "kg", false, 20, 350), number("waist", "Waist circumference", "cm", true, 30, 250),
      single("activity", "Activity level", ["Sedentary", "Lightly Active", "Moderately Active", "Very Active"]),
      single("exercise", "Days exercised each week", ["Never", "1–2 days", "3–5 days", "6–7 days"])
    ]},
    { id: "eating", title: "Eating Habits", questions: [
      single("meals", "Meals per day", ["1", "2", "3", "More than 3"]),
      single("sugar", "Sugary foods or beverages", ["Never", "Rarely", "1–2 times/week", "3–5 times/week", "Daily"]),
      single("processed", "Processed or fast food", ["Rarely", "Weekly", "Several times a week", "Daily"]),
      single("produce", "Daily fruit and vegetable servings", ["0–1", "2–3", "4–5", "More than 5"]),
      single("water", "Daily water intake", water)
    ]},
    { id: "monitoring", title: "Blood Sugar Monitoring", questions: [
      single("monitoring_frequency", "How often do you check blood sugar?", ["Daily", "Weekly", "Occasionally", "Never"]),
      multi("monitoring_devices", "Glucose monitoring devices", ["Glucometer", "Continuous Glucose Monitor (CGM)", "Smartwatch integration", "None"])
    ]},
    { id: "reports", title: "Blood Reports", questions: [
      multi("blood_tests", "Tests completed in the last 12 months", none(["HbA1c", "Fasting Blood Glucose", "Postprandial Blood Glucose (PPBS)", "Fasting Insulin", "Lipid Profile", "Kidney Function Tests", "Liver Function Tests", "Urine Microalbumin", "Vitamin D", "Vitamin B12"])),
      report("report_upload")
    ]},
    { id: "medications", title: "Medications", questions: [multi("medications", "Current diabetes medications", ["Metformin", "Insulin", "GLP-1 medications", "SGLT2 inhibitors", "Sulfonylureas", "DPP-4 inhibitors", "Other diabetes medications", "No medications"])]},
    { id: "complications", title: "Diabetes Complications", questions: [multi("complications", "Have you been diagnosed with:", none(["High Blood Pressure", "High Cholesterol", "Fatty Liver (NAFLD)", "Kidney Disease", "Eye Problems (Diabetic Retinopathy)", "Nerve Damage (Neuropathy)", "Heart Disease", "Foot Ulcers"]))]},
    { id: "recovery", title: "Sleep & Stress", questions: [single("sleep", "Average sleep duration", sleep), single("stress", "How would you rate your stress?", stress)]},
    { id: "goals", title: "Goals", description: "Select up to 3.", questions: [multi("goals", "What would you like to achieve?", ["Lower HbA1c", "Improve blood sugar control", "Lose weight", "Reduce medication dependence (under medical supervision)", "Increase energy", "Improve heart health", "Build healthy eating habits", "Increase physical activity", "Improve sleep", "Prevent diabetes complications"], 3)]},
    { id: "wearables", title: "Wearables & Tracking", questions: [multi("wearables", "Devices in use", devices)]}
  ]
};

const metabolic: AssessmentDefinition = {
  key: "metabolic_reset",
  title: "Metabolic Reset Assessment",
  version: "2026-07-23",
  outputLabels: ["Overall Metabolic Health Score", "Nutrition Score", "Activity Score", "Sleep & Recovery Score", "Stress Score", "Weight Management Score"],
  sections: [
    ...onboarding.sections.slice(0, 1),
    { id: "goals", title: "Your Goals", description: "Select up to 3.", questions: [multi("goals", "What do you want to achieve?", ["Lose weight", "Reduce belly fat", "Increase energy", "Improve metabolism", "Improve blood sugar control", "Reduce cravings", "Improve gut health", "Better sleep", "Reduce stress", "Build muscle", "Improve fitness", "Improve overall wellness"], 3)]},
    { id: "conditions", title: "Current Health Conditions", questions: [multi("conditions", "Diagnosed conditions", none(["Prediabetes", "Type 2 Diabetes", "PCOS", "Fatty Liver (NAFLD)", "High Blood Pressure", "High Cholesterol", "Thyroid Disorder", "Obesity", "Sleep Apnea"]))]},
    { id: "symptoms", title: "Symptoms", questions: [multi("symptoms", "Symptoms experienced regularly", none(["Weight gain", "Difficulty losing weight", "Belly fat", "Constant fatigue", "Brain fog", "Sugar cravings", "Frequent hunger", "Low energy after meals", "Poor sleep", "Bloating", "Constipation", "Mood swings", "Joint pain"]))]},
    { id: "weight", title: "Weight History", questions: [
      single("weight_change", "Weight change in the past year", ["Lost more than 5 kg", "Lost 2–5 kg", "Stable", "Gained 2–5 kg", "Gained more than 5 kg"]),
      single("weight_distribution", "Where do you mainly store excess weight?", ["Around the abdomen", "Hips and thighs", "Evenly distributed", "Not sure"])
    ]},
    { id: "eating", title: "Eating Habits", questions: [
      single("meals", "Meals per day", ["1", "2", "3", "More than 3"]),
      single("snacking", "Do you snack between meals?", ["Never", "Occasionally", "Frequently"]),
      single("late_eating", "Late-night eating", ["Never", "1–2 times/week", "3–5 times/week", "Almost daily"]),
      single("sugar", "Sugary foods", ["Never", "Occasionally", "Weekly", "Daily"]),
      single("sweet_drinks", "Sweetened beverages", ["Never", "Occasionally", "Weekly", "Daily"]),
      single("processed", "Processed foods", ["Never", "Occasionally", "Weekly", "Daily"]),
      single("takeaway", "Restaurant/Takeaway meals", ["Never", "Occasionally", "Weekly", "Daily"]),
      single("water", "Daily water intake", water)
    ]},
    { id: "activity", title: "Physical Activity", questions: [
      single("activity", "Activity level", ["Sedentary", "Lightly Active", "Moderately Active", "Very Active"]),
      single("exercise", "Exercise frequency", ["Never", "1–2 days/week", "3–5 days/week", "6–7 days/week"]),
      single("steps", "Average daily steps", ["Less than 3,000", "3,000–5,000", "5,000–8,000", "More than 8,000", "Don't know"])
    ]},
    { id: "sleep", title: "Sleep & Recovery", questions: [
      single("sleep_duration", "Average sleep duration", sleep),
      single("sleep_quality", "Sleep quality", ["Very Poor", "Poor", "Fair", "Good", "Excellent"]),
      single("refreshed", "Do you wake feeling refreshed?", ["Always", "Often", "Sometimes", "Rarely", "Never"])
    ]},
    { id: "mental", title: "Stress & Mental Wellness", questions: [
      single("stress", "Stress level", stress),
      scale("overwhelmed", "How often do you feel overwhelmed?", frequency)
    ]},
    { id: "reports", title: "Blood Reports", questions: [
      multi("blood_tests", "Tests completed in the last 12 months", none(["HbA1c", "Fasting Blood Glucose", "Fasting Insulin", "Lipid Profile", "Liver Function Test", "Thyroid Profile", "Vitamin D", "Vitamin B12", "hs-CRP (Inflammation Marker)"])),
      report("report_upload")
    ]},
    { id: "medications", title: "Medications", questions: [multi("medications", "Currently taking medication for:", none(["Diabetes", "Blood Pressure", "Cholesterol", "Thyroid", "Weight Management"]))]},
    { id: "wearables", title: "Wearables & Tracking", questions: [multi("wearables", "Devices in use", devices)]},
    { id: "readiness", title: "Readiness for Change", questions: [
      single("motivation", "How motivated are you to improve your health?", ["Just Exploring", "Somewhat Motivated", "Highly Motivated", "Ready to Start Today"]),
      single("challenge", "What is your biggest challenge?", ["Lack of time", "Staying consistent", "Food cravings", "Emotional eating", "Lack of motivation", "Limited knowledge", "Other"])
    ]}
  ]
};

export const assessmentDefinitions: Record<string, AssessmentDefinition> = {
  wellness: onboarding,
  beauty: onboarding,
  autoimmune: onboarding,
  pcos,
  diabetes,
  metabolic: metabolic,
  metabolic_reset: metabolic
};

export function visibleQuestions(section: AssessmentSection, answers: Record<string, AssessmentValue>) {
  return section.questions.filter(question => {
    if (!question.showWhen) return true;
    const value = answers[question.showWhen.id];
    const values = Array.isArray(value) ? value : value ? [value] : [];
    return values.some(item => question.showWhen!.includes.includes(item));
  });
}

export function validateSection(section: AssessmentSection, answers: Record<string, AssessmentValue>) {
  for (const question of visibleQuestions(section, answers)) {
    if (question.optional || question.type === "report") continue;
    const value = answers[question.id];
    if (!value || (Array.isArray(value) && value.length === 0)) return `Please answer “${question.label}”.`;
    if (question.type === "number") {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) return `Enter a valid value for “${question.label}”.`;
      if (question.min != null && numeric < question.min) return `${question.label} must be at least ${question.min}.`;
      if (question.max != null && numeric > question.max) return `${question.label} must be no more than ${question.max}.`;
    }
  }
  return null;
}

export function serializeAssessment(definition: AssessmentDefinition, answers: Record<string, AssessmentValue>) {
  return definition.sections.flatMap(section => visibleQuestions(section, answers)
    .filter(question => question.type !== "report" && answers[question.id] != null)
    .map(question => {
      const value = answers[question.id];
      return `${section.title} — ${question.label}: ${Array.isArray(value) ? value.join(", ") : value}`;
    })).slice(0, 80);
}
