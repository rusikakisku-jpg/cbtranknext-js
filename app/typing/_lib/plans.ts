/** Plan prices for /typing — the only place prices are defined for the server. */
export const PLAN_CATALOG = {
  free: {
    planTier: 'free' as const,
    name: 'Free Forever Plan',
    amountInr: 0,
    daysValid: 0,
  },
  pro_quarterly: {
    planTier: 'pro' as const,
    name: 'Pro Pass Quarterly (3 Months)',
    amountInr: 249,
    daysValid: 90,
  },
  pro_annual: {
    planTier: 'pro' as const,
    name: 'Pro Pass Annual (12 Months)',
    amountInr: 499,
    daysValid: 365,
  },
};
