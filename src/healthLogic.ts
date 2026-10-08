export function localAssessment(programKey = "pcos", answers: string[] = []) {
  const assessmentContext: Record<string, { title: string; focus: string }> = {
    pcos: { title: "PCOS Reversal", focus: "cycle and metabolic health" },
    metabolic: { title: "Metabolic Reset", focus: "metabolic health" },
    metabolic_reset: { title: "Metabolic Reset", focus: "metabolic health" },
    diabetes: { title: "Diabetes Care", focus: "blood sugar health" },
    autoimmune: { title: "Autoimmune Support", focus: "inflammation and symptoms" },
    beauty: { title: "Beauty From Within", focus: "skin and hair wellness" },
    wellness: { title: "Everyday Wellness", focus: "everyday wellness" }
  };
  const context = assessmentContext[programKey] || assessmentContext.wellness;
  const text = answers.join(" ").toLowerCase();
  const concernCount = ["frequently irregular", "rarely have periods", "above 7%", "very high", "poor sleep", "constant fatigue", "difficulty losing", "insulin resistance", "foot ulcers", "kidney disease", "heart disease"].filter(term => text.includes(term)).length;
  const risk = concernCount >= 5 ? "high" : concernCount >= 2 ? "moderate" : "low";
  const score = risk === "high" ? 54 : risk === "moderate" ? 68 : 78;
  const nextActions = ["Review your responses with a qualified clinician", "Choose one sustainable nutrition habit", "Track symptoms and routine changes"];
  return { title: `${context.title} Assessment`, risk, score, scores: [{ label: "Overall Wellness", score }, { label: "Metabolic Health", score: Math.max(0, score - (text.includes("sugar") || text.includes("glucose") ? 7 : 1)) }, { label: "Lifestyle", score: Math.max(0, score - (text.includes("sedentary") ? 8 : 0)) }, { label: "Nutrition", score: Math.max(0, score - (text.includes("processed") || text.includes("daily") ? 6 : 0)) }, { label: "Stress & Sleep", score: Math.max(0, score - (text.includes("high") || text.includes("poor") ? 7 : 0)) }], summary: `Your responses suggest ${risk} priority for ${context.focus}.`, focusAreas: [context.focus, "nutrition rhythm", "sleep consistency"], plan: nextActions, nextActions, milestones: [{ timeframe: "1 month", goal: "Build a consistent tracking and daily-routine baseline." }, { timeframe: "3 months", goal: "Review measured trends and refine the plan with professional support." }, { timeframe: "6 months", goal: "Consolidate sustainable habits and reassess health goals." }], questionsForClinician: ["Which findings or tests should we prioritize?", "Do my medications or symptoms change this wellness plan?"], disclaimer: "Educational wellness guidance only; not a diagnosis." };
}
