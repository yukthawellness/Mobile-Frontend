export const PUBLIC_POLICIES = [
  {
    key: "privacy",
    title: "Privacy Policy",
    description: "How Yuktha collects, uses, protects, and manages your information.",
    url: "https://www.yuktha.com/privacy"
  },
  {
    key: "shipping",
    title: "Shipping Policy",
    description: "Delivery, fulfilment, and shipping information for physical orders.",
    url: "https://www.yuktha.com/shipping"
  },
  {
    key: "terms",
    title: "Terms of Use",
    description: "The terms that apply when you use Yuktha services.",
    url: "https://www.yuktha.com/terms"
  }
] as const;

export type PublicPolicy = (typeof PUBLIC_POLICIES)[number];
