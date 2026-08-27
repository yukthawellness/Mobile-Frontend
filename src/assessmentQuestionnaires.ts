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

// Shared scaffolding kept around every condition-specific questionnaire so the
// app can still prefill profile fields, collect medications, and attach reports.
const medicationsSection: AssessmentSection = {
  id: "medications",
  title: "Medications",
  questions: [multi("medications", "Are you currently taking medication for any of these?", none(["Diabetes", "Thyroid", "Blood Pressure", "Cholesterol", "PCOS", "Autoimmune Disease", "Weight Loss"]))]
};

const reportsSection = (tests: string[]): AssessmentSection => ({
  id: "reports",
  title: "Blood Reports",
  questions: [
    multi("blood_tests", "Tests completed in the last 12 months", none(tests)),
    report("report_upload")
  ]
});

const onboarding: AssessmentDefinition = {
  key: "wellness",
  title: "Yuktha Health Assessment",
  version: "2026-08-27",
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
    reportsSection(["HbA1c", "Fasting Sugar", "Lipid Profile", "Liver Function Test", "Vitamin D", "Vitamin B12", "Thyroid Profile", "Hormonal Profile"]),
    medicationsSection,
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

const aboutYou = onboarding.sections[0];
const goalsSection = onboarding.sections[1];
const womensHealthSection = onboarding.sections.find(section => section.id === "women")!;

// PCOS Questionnaire — reframed 2026-08-27 (Yuktha App Redesigns).
const pcos: AssessmentDefinition = {
  key: "pcos",
  title: "PCOS Assessment",
  version: "2026-08-27",
  outputLabels: ["PCOS Health Score", "Hormonal Health Score", "Metabolic Health Score", "Lifestyle Score", "Nutrition Score", "Stress & Sleep Score", "Ayurvedic Dosha Profile"],
  sections: [
    aboutYou,
    goalsSection,
    { id: "menstrual", title: "Menstrual Health", questions: [
      single("cycle_regularity", "How regular are your menstrual cycles?", ["Very regular", "Occasionally irregular", "Frequently irregular", "Very irregular or unpredictable", "I rarely get periods"]),
      single("cycle_length", "What is your usual cycle length?", ["Less than 21 days", "21–35 days", "36–60 days", "More than 60 days", "Not sure"]),
      single("skipped_periods", "How often do you skip periods?", ["Never", "Occasionally", "Frequently", "For several months at a time"]),
      single("menstrual_flow", "How would you describe your menstrual flow?", ["Light", "Moderate", "Heavy", "Very heavy", "Varies significantly"])
    ]},
    { id: "androgen", title: "Skin, Hair & Weight", questions: [
      single("hair_growth", "Do you experience increased facial or body hair growth?", ["No", "Mild", "Moderate", "Significant"]),
      single("acne_skin", "Do you experience acne or unusually oily skin?", ["Never", "Occasionally", "Frequently", "Persistent or severe"]),
      single("scalp_hair", "Have you noticed increased hair fall or thinning of scalp hair?", ["No", "Mild", "Moderate", "Significant"]),
      single("weight_difficulty", "Have you experienced unexplained weight gain or difficulty losing weight?", ["No", "Mild", "Moderate", "Significant"]),
      single("weight_area", "Where do you tend to gain weight most easily?", ["Abdomen/waist", "Hips & thighs", "Overall", "Not applicable"])
    ]},
    { id: "metabolic_signals", title: "Energy & Cravings", questions: [
      single("cravings", "How often do you experience cravings, especially for sweets or refined carbohydrates?", ["Rarely", "Occasionally", "Frequently", "Almost daily"]),
      single("energy_levels", "How would you describe your energy levels during the day?", ["High and stable", "Mostly stable", "Frequent energy dips", "Constantly tired"])
    ]},
    { id: "lifestyle", title: "Sleep, Stress & Activity", questions: [
      single("sleep_quality", "How well do you usually sleep?", ["Very well", "Fairly well", "Frequently disturbed", "Poorly"]),
      single("stress_level", "How would you describe your current stress level?", ["Low", "Mild", "Moderate", "High", "Very high"]),
      single("activity_level", "How physically active are you in a typical week?", ["Very active", "Moderately active", "Lightly active", "Mostly sedentary"])
    ]},
    { id: "history", title: "Diagnosis History", questions: [
      single("pcos_diagnosis", "Have you ever been diagnosed with PCOS or had tests suggesting hormonal or metabolic imbalance?", ["Yes, diagnosed PCOS", "Suspected PCOS", "Abnormal hormone tests", "Abnormal blood sugar or insulin tests", "No"])
    ]},
    reportsSection(["HbA1c", "Fasting Glucose", "Fasting Insulin", "Lipid Profile", "Vitamin D", "Vitamin B12", "Thyroid Profile (TSH, T3, T4)", "Testosterone", "DHEA-S", "LH", "FSH", "AMH"]),
    medicationsSection
  ]
};

// Diabetes Questionnaire — reframed 2026-08-27 (Yuktha App Redesigns).
const diabetes: AssessmentDefinition = {
  key: "diabetes",
  title: "Diabetes Assessment",
  version: "2026-08-27",
  outputLabels: ["Diabetes Health Score", "Blood Sugar Control Score", "Metabolic Health Score", "Nutrition Score", "Lifestyle Score"],
  sections: [
    aboutYou,
    { id: "status", title: "Diabetes Status", questions: [
      single("diabetes_status", "Have you ever been diagnosed with diabetes or prediabetes?", ["No", "Prediabetes", "Type 1 Diabetes", "Type 2 Diabetes", "Gestational Diabetes", "Not sure"]),
      single("diagnosed_when", "When was your diabetes or prediabetes first identified?", ["Never", "Within the last 6 months", "6 months–2 years", "2–5 years", "More than 5 years"]),
      single("hba1c", "Do you know your latest HbA1c level?", ["Less than 5.7%", "5.7–6.4%", "6.5–7%", "7–8%", "Above 8%", "Don't know"]),
      single("glucose_monitoring", "How often do you monitor your blood glucose?", ["Never", "Occasionally", "Once a week", "Daily", "Multiple times a day"])
    ]},
    { id: "symptoms", title: "Symptoms", questions: [
      single("thirst", "How often do you experience excessive thirst or dry mouth?", ["Never", "Occasionally", "Frequently", "Almost daily"]),
      single("urination", "How often do you urinate, especially during the night?", ["Normal", "Occasionally increased", "Frequently increased", "Several times every night"]),
      single("tiredness", "Do you experience unusual tiredness or low energy during the day?", ["Never", "Occasionally", "Frequently", "Almost daily"]),
      single("weight_change", "Have you experienced unexplained weight changes recently?", ["No", "Weight gain", "Weight loss", "Both at different times"]),
      single("hunger", "How often do you experience increased hunger or cravings for sweets/carbohydrates?", ["Rarely", "Occasionally", "Frequently", "Almost daily"])
    ]},
    { id: "lifestyle", title: "Lifestyle & Diet", questions: [
      single("activity_level", "How physically active are you in a typical week?", ["Very active", "Moderately active", "Lightly active", "Mostly sedentary"]),
      single("usual_diet", "How would you describe your usual diet?", ["Mostly home-cooked", "Mixed home-cooked & outside food", "Mostly outside/processed food", "High in sweets/refined carbohydrates"]),
      single("body_weight", "How would you describe your current body weight?", ["Underweight", "Healthy range", "Overweight", "Obese", "Not sure"]),
      single("sleep_quality", "How well do you usually sleep?", ["Very well", "Fairly well", "Frequently disturbed", "Poorly"]),
      single("stress_level", "How would you rate your current stress level?", ["Low", "Mild", "Moderate", "High", "Very high"])
    ]},
    { id: "family", title: "Family History", questions: [
      single("family_history", "Does anyone in your immediate family have diabetes?", ["No", "Parent", "Sibling", "Multiple family members", "Not sure"])
    ]},
    reportsSection(["HbA1c", "Fasting Blood Glucose", "Postprandial Blood Glucose (PPBS)", "Fasting Insulin", "Lipid Profile", "Kidney Function Tests", "Liver Function Tests", "Urine Microalbumin", "Vitamin D", "Vitamin B12"]),
    medicationsSection
  ]
};

// Metabolic Reset Questionnaire — reframed 2026-08-27 (Yuktha App Redesigns).
const metabolic: AssessmentDefinition = {
  key: "metabolic_reset",
  title: "Metabolic Reset Assessment",
  version: "2026-08-27",
  outputLabels: ["Overall Metabolic Health Score", "Nutrition Score", "Activity Score", "Sleep & Recovery Score", "Stress Score", "Weight Management Score"],
  sections: [
    aboutYou,
    { id: "goal", title: "Your Goal", questions: [
      single("primary_goal", "What is your primary goal for joining the Metabolic Reset Program?", ["Weight management", "Improve blood sugar", "Improve energy", "Reduce cravings", "Improve digestion", "Improve overall metabolic health"]),
      single("weight_trend", "How would you describe your current weight trend?", ["Stable", "Gradually increasing", "Rapidly increasing", "Gradually decreasing", "Fluctuating frequently"]),
      single("weight_area", "Where do you tend to gain weight most easily?", ["Abdomen/waist", "Hips & thighs", "Overall body", "No significant weight gain"])
    ]},
    { id: "patterns", title: "Metabolic Patterns", questions: [
      single("cravings", "How often do you experience strong cravings for sweets or refined carbohydrates?", ["Rarely", "Occasionally", "Frequently", "Almost daily"]),
      single("post_meal", "How do you usually feel 1–3 hours after eating a meal?", ["Energetic", "Comfortable and satisfied", "Sleepy", "Hungry again quickly", "Bloated or uncomfortable"]),
      single("energy_levels", "How would you describe your energy levels throughout the day?", ["Stable throughout the day", "Mild afternoon dip", "Frequent energy crashes", "Constantly low energy"]),
      single("hunger_between", "How often do you feel hungry between meals?", ["Rarely", "Occasionally", "Frequently", "Almost every day"])
    ]},
    { id: "eating", title: "Eating & Lifestyle", questions: [
      single("eating_pattern", "How would you describe your usual eating pattern?", ["Regular meals", "Irregular meal timings", "Frequently skip meals", "Frequent snacking", "Late-night eating"]),
      single("processed_food", "How often do you consume sugary drinks, sweets, refined grains, or highly processed foods?", ["Rarely", "1–2 times a week", "3–5 times a week", "Daily", "Multiple times a day"]),
      single("activity_level", "How physically active are you in a typical week?", ["Very active", "Moderately active", "Lightly active", "Mostly sedentary"]),
      single("sleep_quality", "How well do you usually sleep?", ["Very well", "Fairly well", "Frequently disturbed", "Poorly"]),
      single("stress_level", "How would you rate your current stress level?", ["Low", "Mild", "Moderate", "High", "Very high"]),
      single("digestive", "Do you frequently experience digestive symptoms?", ["No", "Bloating", "Constipation", "Acidity or reflux", "Gas", "Multiple symptoms"])
    ]},
    { id: "history", title: "Health History", questions: [
      single("told_conditions", "Have you ever been told that you have any of the following?", ["None", "Prediabetes", "Diabetes", "High cholesterol or triglycerides", "High blood pressure", "Fatty liver", "PCOS", "Don't know"]),
      single("metabolic_health", "How would you describe your overall metabolic health?", ["I feel healthy", "I have some concerns", "I have multiple health concerns", "I have diagnosed metabolic conditions", "I'm not sure"])
    ]},
    reportsSection(["HbA1c", "Fasting Blood Glucose", "Fasting Insulin", "Lipid Profile", "Liver Function Test", "Thyroid Profile", "Vitamin D", "Vitamin B12", "hs-CRP (Inflammation Marker)"]),
    medicationsSection
  ]
};

// Wellness Assessment Questionnaire — reframed 2026-08-27 (Yuktha App Redesigns).
const wellness: AssessmentDefinition = {
  key: "wellness",
  title: "Wellness Assessment",
  version: "2026-08-27",
  outputLabels: ["Wellness Score", "Energy Score", "Sleep Quality Score", "Stress Management Score", "Physical Activity Score", "Recovery Score"],
  sections: [
    aboutYou,
    { id: "goals", title: "Your Goals", questions: [
      single("wellness_goal", "What is your main wellness goal right now?", ["Improve overall health", "Increase energy", "Manage stress", "Improve sleep", "Improve fitness", "Improve digestion", "Healthy weight management"]),
      single("overall_health", "How would you rate your overall health currently?", ["Excellent", "Good", "Fair", "Poor"])
    ]},
    { id: "energy_sleep", title: "Energy & Sleep", questions: [
      single("energy_levels", "How would you describe your energy levels throughout the day?", ["High and consistent", "Mostly good", "Frequent energy dips", "Low most of the day"]),
      single("sleep_quality", "How well do you usually sleep?", ["Very well", "Fairly well", "Frequently disturbed", "Poorly"]),
      single("sleep_hours", "How many hours do you usually sleep?", ["Less than 5 hours", "5–6 hours", "6–7 hours", "7–9 hours", "More than 9 hours"])
    ]},
    { id: "mind", title: "Stress & Mind", questions: [
      single("stress_level", "How would you rate your current stress level?", ["Very low", "Low", "Moderate", "High", "Very high"]),
      single("overwhelmed", "How often do you feel mentally exhausted or overwhelmed?", ["Rarely", "Occasionally", "Frequently", "Almost daily"]),
      single("emotional_wellbeing", "How satisfied are you with your current emotional well-being?", ["Very satisfied", "Satisfied", "Neutral", "Dissatisfied", "Very dissatisfied"])
    ]},
    { id: "nutrition", title: "Nutrition & Activity", questions: [
      single("eating_habits", "How would you describe your usual eating habits?", ["Mostly balanced", "Generally healthy but inconsistent", "Frequently eat outside or processed foods", "Irregular eating pattern"]),
      single("nutrient_foods", "How often do you consume fruits, vegetables, whole grains, nuts, or other nutrient-rich foods?", ["Daily", "4–6 days a week", "1–3 days a week", "Rarely"]),
      single("water_intake", "How much water do you typically drink each day?", ["Less than 1 L", "1–1.5 L", "1.5–2 L", "More than 2 L", "Not sure"]),
      single("activity_level", "How physically active are you during a typical week?", ["Very active", "Moderately active", "Lightly active", "Mostly sedentary"])
    ]},
    { id: "physical", title: "Physical Symptoms", questions: [
      single("digestive_discomfort", "How often do you experience digestive discomfort?", ["Never", "Occasionally", "Frequently", "Almost daily"]),
      single("aches", "How often do you experience headaches, body aches, or general physical discomfort?", ["Rarely", "Occasionally", "Frequently", "Almost daily"]),
      single("habit_consistency", "How consistent are you with healthy habits?", ["Very consistent", "Usually consistent", "Sometimes consistent", "Struggle to maintain them"])
    ]},
    womensHealthSection,
    reportsSection(["HbA1c", "Fasting Sugar", "Lipid Profile", "Liver Function Test", "Vitamin D", "Vitamin B12", "Thyroid Profile", "Complete Blood Count"]),
    medicationsSection
  ]
};

// Autoimmune Questionnaire — 2026-08-27. The redesign PDF has no reframed autoimmune
// form, so these questions are authored in the same style as the other conditions and
// keep the shared About You / Goals / Blood Reports / Medications scaffolding.
const autoimmune: AssessmentDefinition = {
  key: "autoimmune",
  title: "Autoimmune Assessment",
  version: "2026-08-27",
  outputLabels: ["Autoimmune Wellness Score", "Inflammation Score", "Symptom Burden Score", "Gut Health Score", "Sleep & Recovery Score", "Stress Score"],
  sections: [
    aboutYou,
    goalsSection,
    { id: "diagnosis", title: "Diagnosis & History", questions: [
      single("autoimmune_status", "Have you been diagnosed with an autoimmune condition?", ["Yes, confirmed diagnosis", "Suspected / under investigation", "Abnormal antibody or inflammation tests", "No, but strong family history", "No"]),
      single("condition_type", "Which best describes your condition?", ["Thyroid (Hashimoto's / Graves')", "Rheumatoid arthritis", "Lupus (SLE)", "Psoriasis / psoriatic arthritis", "Inflammatory bowel disease (Crohn's / colitis)", "Celiac disease", "Multiple sclerosis", "Other / not sure", "Not applicable"]),
      single("diagnosed_when", "When were you first diagnosed or first noticed symptoms?", ["Within the last 6 months", "6 months–2 years", "2–5 years", "More than 5 years", "Not applicable"]),
      single("disease_activity", "How would you describe your condition right now?", ["In remission / well controlled", "Mostly stable with occasional flares", "Frequent flares", "Currently in a flare", "Not sure"])
    ]},
    { id: "inflammation", title: "Inflammation & Flare Patterns", questions: [
      single("flare_frequency", "How often do you experience flare-ups?", ["Rarely or never", "A few times a year", "Monthly", "Weekly", "Almost constantly"]),
      single("flare_triggers", "What most often seems to trigger your flares?", ["Stress", "Poor sleep", "Certain foods", "Infections / illness", "Physical overexertion", "Hormonal changes", "No clear pattern"]),
      single("morning_stiffness", "Do you experience joint pain or morning stiffness?", ["No", "Mild, resolves quickly", "Moderate, lasts under an hour", "Significant, lasts more than an hour"]),
      single("inflammation_markers", "Do you know your latest inflammation markers (CRP / ESR)?", ["Normal", "Mildly elevated", "Significantly elevated", "Don't know"])
    ]},
    { id: "symptoms", title: "Symptoms", questions: [
      single("fatigue", "How would you describe your energy and fatigue levels?", ["Good energy most days", "Mild fatigue", "Frequent fatigue that limits activities", "Severe, debilitating fatigue"]),
      single("brain_fog", "How often do you experience brain fog or difficulty concentrating?", ["Rarely", "Occasionally", "Frequently", "Almost daily"]),
      single("skin_symptoms", "Do you experience skin symptoms (rashes, hives, psoriasis patches)?", ["No", "Occasionally", "Frequently", "Persistent"])
    ]},
    { id: "gut", title: "Triggers & Gut Health", questions: [
      single("digestive_symptoms", "How often do you experience digestive symptoms (bloating, pain, irregular stools)?", ["Rarely", "Occasionally", "Frequently", "Almost daily"]),
      single("food_reactions", "Do you notice reactions to specific foods (gluten, dairy, nightshades, etc.)?", ["No known reactions", "Suspected reactions", "Confirmed intolerances", "Not sure"]),
      single("diet_pattern", "How would you describe your current diet?", ["Mostly whole, home-cooked foods", "Mixed home-cooked and processed", "Mostly processed or outside food", "Already following an anti-inflammatory / elimination diet"])
    ]},
    { id: "recovery", title: "Sleep, Stress & Energy", questions: [
      single("sleep_quality", "How well do you usually sleep?", ["Very well", "Fairly well", "Frequently disturbed", "Poorly"]),
      single("stress_level", "How would you rate your current stress level?", ["Low", "Mild", "Moderate", "High", "Very high"]),
      single("activity_level", "How physically active are you in a typical week?", ["Very active", "Moderately active", "Lightly active", "Mostly sedentary — activity worsens symptoms"])
    ]},
    reportsSection(["hs-CRP", "ESR", "ANA", "Complete Blood Count", "Ferritin", "Vitamin D", "Vitamin B12", "Thyroid Profile (TSH, T3, T4)", "Thyroid Antibodies (TPO)", "Liver Function Test"]),
    medicationsSection
  ]
};

export const assessmentDefinitions: Record<string, AssessmentDefinition> = {
  wellness,
  onboarding,
  beauty: onboarding,
  autoimmune,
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
