export const siteConfig = {
  name: "GolfGives",
  description: "Premium golf experiences that drive charitable impact",
  url: "https://golfgives.com",
};

export const plans = [
  {
    id: "birdie" as const,
    name: "Birdie",
    price: 29,
    yearlyPrice: 290,
    interval: "month",
    features: [
      "2 charity events per month",
      "Community forum access",
      "Digital scorecard",
      "Monthly newsletter",
    ],
  },
  {
    id: "eagle" as const,
    name: "Eagle",
    price: 79,
    yearlyPrice: 790,
    interval: "month",
    popular: true,
    features: [
      "Unlimited charity events",
      "Priority registration",
      "Pro tips & coaching",
      "Exclusive merchandise",
      "Quarterly charity report",
    ],
  },
  {
    id: "albatross" as const,
    name: "Albatross",
    price: 149,
    yearlyPrice: 1490,
    interval: "month",
    features: [
      "Everything in Eagle",
      "VIP tournament access",
      "Personal caddy matching",
      "Annual golf retreat",
      "Tax deduction reports",
      "Direct charity selection",
    ],
  },
] as const;

export const navLinks = [
  { href: "/events", label: "Events" },
  { href: "/charities", label: "Charities" },
  { href: "/subscriptions", label: "Plans" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/results", label: "Results" },
  { href: "/donate", label: "Donate" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/admin", label: "Admin" },
];
