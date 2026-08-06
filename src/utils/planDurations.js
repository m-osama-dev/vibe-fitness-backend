export const PLAN_DURATION_DAYS = {
  "Basic Plan": 30,
  "Regular Plan": 30,
  "Premium Plan": 30,
};

export function getPlanDuration(planName) {
  return PLAN_DURATION_DAYS[planName] || 30;
}

// "Extend if renewed early, start fresh if already lapsed" — never backdates,
// never creates a gap.
export function computeRenewalExpiry(currentExpiry, planName) {
  const durationMs = getPlanDuration(planName) * 24 * 60 * 60 * 1000;
  const now = new Date();
  const base = currentExpiry > now ? currentExpiry : now;
  return new Date(base.getTime() + durationMs);
}