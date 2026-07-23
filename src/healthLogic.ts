export function localInsight(programKey = "wellness") {
  const map: Record<string, any> = {
    pcos: { title: "PCOS Reversal", score: 74, driver: "insulin resistance and cycle rhythm", recommendation: "Your strongest action today is a protein-first breakfast, a 12-minute post-meal walk, and evening magnesium.", nextActions: ["Protein-first breakfast", "Post-meal walk", "Log cycle symptoms"] },
    metabolic: { title: "Metabolic Reset", score: 71, driver: "visceral fat and sleep consistency", recommendation: "Pair carbs with protein and complete a post-lunch walk to improve your metabolic trend.", nextActions: ["Post-lunch walk", "Earlier dinner", "Hydration target"] },
    diabetes: { title: "Diabetes Care", score: 68, driver: "time-in-range and fasting glucose", recommendation: "Use post-meal movement and meal sequencing to reduce glucose variability.", nextActions: ["Walk after meals", "Vegetables first", "Review CGM trend"] },
    autoimmune: { title: "Autoimmune Support", score: 66, driver: "inflammation and sleep debt", recommendation: "Prioritise a low-inflammatory dinner, hydration, and a consistent sleep window tonight.", nextActions: ["Anti-inflammatory dinner", "Digital detox", "Flare log"] },
    beauty: { title: "Beauty From Within", score: 78, driver: "hydration and micronutrients", recommendation: "Support your skin barrier with hydration, omega-3s, and your evening routine.", nextActions: ["Hydration", "Omega-3", "Barrier routine"] },
    wellness: { title: "Everyday Wellness", score: 71, driver: "sleep, movement, and nutrition rhythm", recommendation: "Complete your supplement stack, breathwork, and protein-rich dinner.", nextActions: ["Supplement stack", "Breathwork", "Protein dinner"] }
  };
  return map[programKey] || map.wellness;
}

export function localChat(message: string, programKey = "wellness") {
  const text = message.toLowerCase();
  if (text.includes("eat") || text.includes("meal") || text.includes("food")) return "Choose protein first, add vegetables, then slow carbs. If the meal is carb-heavy, take a 10-12 minute walk after eating.";
  if (text.includes("exercise") || text.includes("walk")) return "A 20-minute strength session is ideal today. If time is short, walk for 12 minutes after your largest meal.";
  if (text.includes("sleep") || text.includes("stress")) return "Move bedtime 30 minutes earlier and do 5 minutes of slow breathing. This supports glucose stability and hormone recovery.";
  return localInsight(programKey).recommendation;
}

export function localFoodAnalysis(mealName = "Logged meal", ingredients: string[] = []) {
  const joined = `${mealName} ${ingredients.join(" ")}`.toLowerCase();
  const hasRice = joined.includes("rice");
  const hasDal = joined.includes("dal");
  const protein = joined.includes("paneer") || joined.includes("tofu") || joined.includes("egg");
  const calories = 320 + (hasRice ? 140 : 0) + (hasDal ? 90 : 0) + (protein ? 120 : 0);
  const carbsG = 28 + (hasRice ? 32 : 0) + (hasDal ? 12 : 0);
  return {
    mealName,
    calories,
    proteinG: 12 + (hasDal ? 8 : 0) + (protein ? 14 : 0),
    carbsG,
    fatG: 8 + (protein ? 9 : 0),
    glucoseImpact: carbsG > 55 ? "moderate" : "low",
    recommendation: carbsG > 55 ? "Take a 10-12 minute walk after this meal." : "This is balanced. Keep hydration steady."
  };
}

export function localAssessment(programKey = "pcos", answers: string[] = []) {
  const insight = localInsight(programKey);
  const text = answers.join(" ").toLowerCase();
  const concernCount = ["frequently irregular", "rarely have periods", "above 7%", "very high", "poor sleep", "constant fatigue", "difficulty losing", "insulin resistance", "foot ulcers", "kidney disease", "heart disease"].filter(term => text.includes(term)).length;
  const risk = concernCount >= 5 ? "high" : concernCount >= 2 ? "moderate" : "low";
  const score = risk === "high" ? 54 : risk === "moderate" ? 68 : 78;
  return { title: `${insight.title} Assessment`, risk, score, scores: [{ label: "Overall Wellness", score }, { label: "Metabolic Health", score: Math.max(0, score - (text.includes("sugar") || text.includes("glucose") ? 7 : 1)) }, { label: "Lifestyle", score: Math.max(0, score - (text.includes("sedentary") ? 8 : 0)) }, { label: "Nutrition", score: Math.max(0, score - (text.includes("processed") || text.includes("daily") ? 6 : 0)) }, { label: "Stress & Sleep", score: Math.max(0, score - (text.includes("high") || text.includes("poor") ? 7 : 0)) }], summary: `Your responses suggest ${risk} priority for ${insight.driver}.`, focusAreas: [insight.driver, "nutrition rhythm", "sleep consistency"], plan: insight.nextActions, nextActions: insight.nextActions, milestones: [{ timeframe: "1 month", goal: "Build a consistent tracking and daily-routine baseline." }, { timeframe: "3 months", goal: "Review measured trends and refine the plan with professional support." }, { timeframe: "6 months", goal: "Consolidate sustainable habits and reassess health goals." }], questionsForClinician: ["Which findings or tests should we prioritize?", "Do my medications or symptoms change this wellness plan?"], disclaimer: "Educational wellness guidance only; not a diagnosis." };
}
