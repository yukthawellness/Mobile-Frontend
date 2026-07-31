export const demoPrograms = [
  { _id: "demo-wellness", key: "wellness", name: "Wellness Program", tagline: "Build healthier habits and achieve lasting balance", badgeType: "daily_ritual", status: "active" },
  { _id: "demo-pcos", key: "pcos", name: "PCOS Program", tagline: "Balance hormones. Feel your best.", badgeType: "specialized", status: "active" },
  { _id: "demo-metabolic", key: "metabolic_reset", name: "Metabolic Reset", tagline: "Reset your metabolism. Transform your health.", badgeType: "specialized", status: "active" },
  { _id: "demo-diabetes", key: "diabetes", name: "Diabetes Program", tagline: "Take control. Live better.", badgeType: "specialized", status: "active" },
  { _id: "demo-beauty", key: "beauty", name: "Beauty Program", tagline: "Nourish your skin, hair and natural radiance from within", badgeType: "thirty_day_ritual", status: "active" },
  { _id: "demo-autoimmune", key: "autoimmune", name: "Autoimmune Program", tagline: "Reduce inflammation. Improve quality of life.", badgeType: "specialized", status: "active" }
];

export const demoProducts = [
  { _id: "demo-prod-1", sku: "YKT-PCOS", name: "PCOS Hormonal Balance Powder", description: "Targeted support for hormonal balance, menstrual regularity, fertility and everyday energy.", category: ["pcos"], priceInInr: 999, targetAgeGroup: "18–40 years", formulation: ["Powder"], isBestSeller: true },
  { _id: "demo-prod-2", sku: "YKT-MULTI-GUM", name: "Daily Multivitamin Gummies", description: "Daily nutritional support for energy, immunity, bones, muscles and overall wellness.", category: ["general"], priceInInr: 699, targetAgeGroup: "18–60 years", formulation: ["Gummies"] },
  { _id: "demo-prod-3", sku: "YKT-GLOW", name: "Glutathione + Collagen Glow", description: "Beauty-from-within antioxidant, skin brightness and elasticity support.", category: ["beauty", "general"], priceInInr: 1299, targetAgeGroup: "20–45 years", formulation: ["Powder", "Effervescent"], isBestSeller: true },
  { _id: "demo-prod-4", sku: "YKT-MEL-GUM", name: "Melatonin Sleep Gummies", description: "Night-time support for sleep onset and relaxation.", category: ["sleep", "general"], priceInInr: 649, targetAgeGroup: "18–50 years", formulation: ["Gummies"] },
  { _id: "demo-prod-5", sku: "YKT-ACV-EFF", name: "Apple Cider Vinegar Effervescents", description: "Convenient support for digestion, metabolism and weight-management routines.", category: ["metabolic", "pcos"], priceInInr: 599, targetAgeGroup: "18–35 years", formulation: ["Effervescent"] }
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
