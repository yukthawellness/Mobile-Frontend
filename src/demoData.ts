export const demoPrograms = [
  { _id: "demo-wellness", key: "wellness", name: "Wellness Program", tagline: "Build healthier habits and achieve lasting balance", badgeType: "daily_ritual", status: "active" },
  { _id: "demo-pcos", key: "pcos", name: "PCOS Program", tagline: "Balance hormones. Feel your best.", badgeType: "specialized", status: "active" },
  { _id: "demo-metabolic", key: "metabolic_reset", name: "Metabolic Reset", tagline: "Reset your metabolism. Transform your health.", badgeType: "specialized", status: "active" },
  { _id: "demo-diabetes", key: "diabetes", name: "Diabetes Program", tagline: "Take control. Live better.", badgeType: "specialized", status: "active" },
  { _id: "demo-beauty", key: "beauty", name: "Beauty Program", tagline: "Nourish your skin, hair and natural radiance from within", badgeType: "thirty_day_ritual", status: "active" },
  { _id: "demo-autoimmune", key: "autoimmune", name: "Autoimmune Program", tagline: "Reduce inflammation. Improve quality of life.", badgeType: "specialized", status: "active" }
];

export const demoProducts = [
  { _id: "demo-prod-1", sku: "YKT-PCOS", name: "PCOS Hormonal Balance Powder", description: "A targeted powder blend supporting hormonal balance, menstrual regularity, fertility and everyday energy.", category: ["pcos"], priceInInr: 999, targetAgeGroup: "18–40 years", formulation: ["Powder"], isBestSeller: true, servingsPerPack: 30, defaultDailyServings: 1 },
  { _id: "demo-prod-2", sku: "YKT-MULTI-GUM", name: "Daily Multivitamin Gummies", description: "Daily nutritional support for energy, immunity, bones, muscles and overall wellness.", category: ["general"], priceInInr: 699, targetAgeGroup: "18–60 years", formulation: ["Gummies"], servingsPerPack: 60, defaultDailyServings: 2 },
  { _id: "demo-prod-3", sku: "YKT-GLOW", name: "Glutathione + Collagen Glow", description: "A beauty-from-within blend supporting antioxidant protection, skin brightness, elasticity and healthy ageing.", category: ["beauty","general"], priceInInr: 1299, targetAgeGroup: "20–45 years", formulation: ["Powder","Effervescent"], isBestSeller: true, servingsPerPack: 30, defaultDailyServings: 1 },
  { _id: "demo-prod-4", sku: "YKT-MEL-GUM", name: "Melatonin Sleep Gummies", description: "Night-time gummies formulated to support sleep onset, relaxation and antioxidant protection.", category: ["sleep","general"], priceInInr: 649, targetAgeGroup: "18–50 years", formulation: ["Gummies"], servingsPerPack: 60, defaultDailyServings: 1 },
  { _id: "demo-prod-5", sku: "YKT-ACV-EFF", name: "Apple Cider Vinegar Effervescents", description: "Convenient effervescent tablets supporting digestion, metabolism and weight-management routines.", category: ["metabolic","pcos"], priceInInr: 599, targetAgeGroup: "18–35 years", formulation: ["Effervescent"], servingsPerPack: 30, defaultDailyServings: 1 },
  { _id: "demo-prod-6", sku: "YKT-INOSITOL", name: "Myo-Inositol + D-Chiro Blend", description: "A 40:1 inositol powder supporting cycle regularity, insulin sensitivity and ovarian wellness.", category: ["pcos","metabolic"], priceInInr: 1149, targetAgeGroup: "18–40 years", formulation: ["Powder"], isBestSeller: true, servingsPerPack: 60, defaultDailyServings: 2 },
  { _id: "demo-prod-7", sku: "YKT-IRON", name: "Gentle Iron + Vitamin C", description: "A low-nausea iron bisglycinate capsule with vitamin C to support absorption, energy and healthy haemoglobin.", category: ["general","pcos"], priceInInr: 649, targetAgeGroup: "18–45 years", formulation: ["Capsules"], servingsPerPack: 30, defaultDailyServings: 1 },
  { _id: "demo-prod-8", sku: "YKT-BERB", name: "Berberine + Chromium", description: "A metabolic support capsule combining berberine with chromium for healthy glucose and lipid metabolism.", category: ["metabolic","diabetes"], priceInInr: 1099, targetAgeGroup: "25–60 years", formulation: ["Capsules"], servingsPerPack: 60, defaultDailyServings: 2 },
  { _id: "demo-prod-9", sku: "YKT-FIBER", name: "Daily Fibre Blend", description: "A soluble and insoluble fibre powder supporting digestive regularity, satiety and steadier post-meal energy.", category: ["gut","metabolic"], priceInInr: 649, targetAgeGroup: "18–65 years", formulation: ["Powder"], servingsPerPack: 30, defaultDailyServings: 1 },
  { _id: "demo-prod-10", sku: "YKT-PROTEIN", name: "Plant Protein Blend", description: "A pea and brown rice protein blend with a complete amino acid profile, supporting muscle maintenance and satiety.", category: ["general","metabolic"], priceInInr: 1499, targetAgeGroup: "18–60 years", formulation: ["Powder"], servingsPerPack: 30, defaultDailyServings: 1 },
  { _id: "demo-prod-11", sku: "YKT-OMEGA3", name: "Omega-3 Fish Oil", description: "Molecularly distilled EPA and DHA softgels supporting heart, brain and joint wellness.", category: ["general","autoimmune"], priceInInr: 899, targetAgeGroup: "18–65 years", formulation: ["Softgels"], servingsPerPack: 60, defaultDailyServings: 2 },
  { _id: "demo-prod-12", sku: "YKT-VITD3", name: "Vitamin D3 + K2", description: "A daily D3 and K2 capsule supporting calcium absorption, bone strength and immune resilience.", category: ["general"], priceInInr: 599, targetAgeGroup: "18–65 years", formulation: ["Capsules"], servingsPerPack: 60, defaultDailyServings: 1 },
  { _id: "demo-prod-13", sku: "YKT-B12", name: "Vitamin B12 + Folate", description: "An active-form B12 and folate tablet supporting energy metabolism, nerve function and healthy red blood cells.", category: ["general"], priceInInr: 499, targetAgeGroup: "18–65 years", formulation: ["Tablets"], servingsPerPack: 60, defaultDailyServings: 1 },
  { _id: "demo-prod-14", sku: "YKT-CALC", name: "Calcium + Vitamin D3", description: "A daily calcium citrate and D3 tablet supporting bone density, muscle function and long-term skeletal health.", category: ["general"], priceInInr: 599, targetAgeGroup: "25–65 years", formulation: ["Tablets"], servingsPerPack: 60, defaultDailyServings: 2 },
  { _id: "demo-prod-15", sku: "YKT-MAG", name: "Magnesium Glycinate", description: "A highly absorbable magnesium glycinate capsule supporting relaxation, sleep quality and muscle recovery.", category: ["sleep","general"], priceInInr: 749, targetAgeGroup: "18–65 years", formulation: ["Capsules"], servingsPerPack: 60, defaultDailyServings: 2 },
  { _id: "demo-prod-16", sku: "YKT-ASHWA", name: "Ashwagandha KSM-66", description: "A standardised root extract capsule supporting the everyday stress response, steady energy and restful sleep.", category: ["stress","general"], priceInInr: 699, targetAgeGroup: "18–55 years", formulation: ["Capsules"], servingsPerPack: 60, defaultDailyServings: 1 },
  { _id: "demo-prod-17", sku: "YKT-PROBIO", name: "Daily Probiotic 20B CFU", description: "A multi-strain probiotic capsule supporting digestive comfort, gut microbiome balance and immunity.", category: ["gut","general"], priceInInr: 899, targetAgeGroup: "18–65 years", formulation: ["Capsules"], servingsPerPack: 30, defaultDailyServings: 1 },
  { _id: "demo-prod-18", sku: "YKT-CURCU", name: "Curcumin + Piperine", description: "A high-absorption curcumin capsule with piperine, supporting joint comfort and a healthy inflammatory response.", category: ["autoimmune","general"], priceInInr: 849, targetAgeGroup: "25–65 years", formulation: ["Capsules"], servingsPerPack: 60, defaultDailyServings: 2 },
  { _id: "demo-prod-19", sku: "YKT-COLL-PEP", name: "Marine Collagen Peptides", description: "Hydrolysed type I marine collagen peptides supporting skin elasticity, hydration, hair strength and joint comfort.", category: ["beauty"], priceInInr: 1399, targetAgeGroup: "25–55 years", formulation: ["Powder"], isBestSeller: true, servingsPerPack: 30, defaultDailyServings: 1 },
  { _id: "demo-prod-20", sku: "YKT-BIOTIN", name: "Biotin + Zinc Hair & Nail", description: "A daily biotin and zinc tablet supporting hair strength, nail resilience and normal skin condition.", category: ["beauty"], priceInInr: 599, targetAgeGroup: "18–45 years", formulation: ["Tablets"], servingsPerPack: 60, defaultDailyServings: 1 }
];

export const demoTests = [
  { _id: "demo-test-1", name: "Metabolic Health Panel", category: "metabolic", tagline: "Understand glucose and lipid health", description: "Includes HbA1c, fasting glucose and lipid markers.", priceInInr: 1499, turnaroundHours: 48 },
  { _id: "demo-test-2", name: "Hormonal Wellness Panel", category: "hormonal", tagline: "A focused hormone snapshot", description: "A baseline panel supporting PCOS and cycle discussions.", priceInInr: 1899, turnaroundHours: 72 },
  { _id: "demo-test-3", name: "Advanced Inflammation Panel", category: "autoimmune", tagline: "Inflammation and nutrient markers", description: "CRP, ESR, ferritin, vitamin D and B12.", priceInInr: 1099, turnaroundHours: 48 }
];

export const demoExperts = [
  { _id: "demo-expert-1", name: "Dr. Meera Nair", specialty: "nutritionist", bioQuote: "Food plans should fit real lives.", consultationFeeInInr: 899, sessionLengthMinutes: 30 },
  { _id: "demo-expert-2", name: "Dr. Arjun Rao", specialty: "doctor", bioQuote: "Clarity first, then sustainable action.", consultationFeeInInr: 1199, sessionLengthMinutes: 30 },
  { _id: "demo-expert-3", name: "Kavya Menon", specialty: "mindfulness coach", bioQuote: "Small nervous-system rituals compound.", consultationFeeInInr: 699, sessionLengthMinutes: 25 }
];

export const demoReminders = [
  { _id: "demo-rem-1", title: "Post-lunch movement", category: "lifestyle", habitType: "movement", actionText: "Take a comfortable walk, if it feels safe today.", actionMinimum: "Walk for 5 minutes.", actionTarget: "Walk for 10 minutes.", actionStretch: "Walk for 20 minutes.", timesOfDay: ["14:00"], alertsEnabled: true },
  { _id: "demo-rem-2", title: "Build a balanced meal", category: "nutrition", habitType: "meal", actionText: "Include protein, vegetables and a high-fibre carbohydrate.", timesOfDay: ["12:45"], alertsEnabled: true },
  { _id: "demo-rem-3", title: "Clinician-prescribed vitamin D", supplementName: "Vitamin D3", category: "treatment", habitType: "nutrient", actionText: "Follow the dose in your care plan.", dosageAmount: 1000, dosageUnit: "IU", timesOfDay: ["13:00"], alertsEnabled: true, treatmentLocked: true }
];

export const demoNotifications = [
  { _id: "demo-notif-1", title: "Follicular phase insight", body: "Strength training and protein-first meals are high-impact today.", isRead: false },
  { _id: "demo-notif-2", title: "Supplement due", body: "Vitamin D3 + K2 is due after lunch.", isRead: false },
  { _id: "demo-notif-3", title: "Expert consult tomorrow", body: "Nutrition consultation with Dr. Meera Nair at 10:00 AM.", isRead: true }
];

export const demoPlans = [
  { _id: "demo-plan-1", label: "1 Month Product Bundle", durationMonths: 1, shipmentCount: 1, priceInInr: 1999, purchaseKind: "physical_bundle", digitalAccessIncluded: false, includedProducts: [{ sku: "YKT-PCOS", name: "PCOS Hormonal Balance Powder", qtyPerShipment: 1 }], features: [{ key: "nutritionist", label: "Private 1:1 nutritionist consultations", tierValue: 1, benefitType: "one_to_one_service" }, { key: "doctor", label: "Private 1:1 doctor consultations", tierValue: 1, benefitType: "one_to_one_service" }] },
  { _id: "demo-plan-3", label: "3 Month Product Bundle", durationMonths: 3, shipmentCount: 3, priceInInr: 4999, purchaseKind: "physical_bundle", digitalAccessIncluded: false, isMostPopular: true, includedProducts: [{ sku: "YKT-PCOS", name: "PCOS Hormonal Balance Powder", qtyPerShipment: 1 }], features: [{ key: "nutritionist", label: "Private 1:1 nutritionist consultations", tierValue: 3, benefitType: "one_to_one_service" }, { key: "doctor", label: "Private 1:1 doctor consultations", tierValue: 2, benefitType: "one_to_one_service" }] },
  { _id: "demo-plan-6", label: "6 Month Product Bundle", durationMonths: 6, shipmentCount: 6, priceInInr: 8999, purchaseKind: "physical_bundle", digitalAccessIncluded: false, isBestValue: true, includedProducts: [{ sku: "YKT-PCOS", name: "PCOS Hormonal Balance Powder", qtyPerShipment: 1 }], features: [{ key: "nutritionist", label: "Private 1:1 nutritionist consultations", tierValue: 6, benefitType: "one_to_one_service" }, { key: "doctor", label: "Private 1:1 doctor consultations", tierValue: 4, benefitType: "one_to_one_service" }] }
];

// Dates are computed at load so the offline demo always shows a live-looking week
// rather than a frozen one from whenever this file was written.
const demoDay = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

export const demoAdherence = {
  days: 30,
  activeReminders: 4,
  taken: 46,
  skipped: 7,
  recorded: 53,
  adherencePct: 78,
  scheduled: 60,
  completed: 47,
  byCategory: {},
  byReminder: [],
  checkIns: []
};

export const demoHealthSummary = {
  capturedAt: new Date().toISOString(),
  metrics: { steps: 8240, sleepHours: 7.1, restingHeartRateBpm: 64, activeEnergyKcal: 430, hrvMs: 48 },
  analysis: { score: 80, status: "stable" }
};

export const demoProgress = {
  date: demoDay(0),
  timezone: "Asia/Kolkata",
  score: 80,
  band: "green",
  subScores: { metabolic: 78, lifestyle: 84, sleepStress: 80, nutrition: 74 },
  mood: "good",
  coach: { icon: "spark", text: "Strong day so far. One more pillar closes it out." },
  pillars: [
    { key: "hydration", label: "Hydration", tracked: true, met: true, scheduled: 4, completed: 4, pct: 100, detail: "4 of 4 done" },
    { key: "activity", label: "Activity", tracked: true, met: true, scheduled: 100, completed: 100, pct: 100, detail: "8,240 steps" },
    { key: "medicine", label: "Medicine", tracked: true, met: true, scheduled: 1, completed: 1, pct: 100, detail: "1 of 1 done" },
    { key: "mindset", label: "Stress & sleep routines", tracked: true, met: false, scheduled: 1, completed: 0, pct: 0, detail: "0 of 1 done" }
  ],
  metToday: 3,
  trackedToday: 4,
  streak: {
    current: 6,
    breaksAt: 3,
    days: [
      { date: demoDay(-6), state: "full", met: 4, missed: 0, tracked: 4 },
      { date: demoDay(-5), state: "full", met: 4, missed: 0, tracked: 4 },
      { date: demoDay(-4), state: "part", met: 3, missed: 1, tracked: 4 },
      { date: demoDay(-3), state: "full", met: 4, missed: 0, tracked: 4 },
      { date: demoDay(-2), state: "full", met: 4, missed: 0, tracked: 4 },
      { date: demoDay(-1), state: "part", met: 2, missed: 2, tracked: 4 },
      { date: demoDay(0), state: "part", met: 3, missed: 1, tracked: 4 }
    ]
  }
};

export const demoRestock = [
  {
    id: "demo-restock-1",
    productId: "demo-prod-2",
    productName: "Daily Multivitamin Gummies",
    sku: "YKT-MULTI-GUM",
    qty: 1,
    purchasedAt: new Date(Date.now() - 62 * 86_400_000).toISOString(),
    runOutAt: demoDay(4),
    notifyAt: demoDay(-3),
    status: "notified",
    daysLeft: 4,
    due: true,
    impact: {
      note: "You logged 82% of your Daily Multivitamin Gummies doses over the past 2 months. Across the same 2 months, your health score moved from 68 to 80. That pack has roughly 4 days left — reordering now keeps your routine going without a gap.",
      adherencePct: 82,
      scoreBefore: 68,
      scoreAfter: 80,
      daysElapsed: 62,
      daysLeft: 4
    }
  }
];
