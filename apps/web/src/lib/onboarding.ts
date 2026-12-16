/**
 * Pure onboarding routing shared by server guards and client auth forms.
 * Accounts whose step is still `age_gate`/`account` (not produced by current
 * registration) land on the authenticated account page rather than looping
 * back to the public onboarding entry.
 */
export function onboardingPathForStep(step: string | null | undefined): string {
  if (step === "age_gate" || step === "account") {
    return "/account";
  }
  return "/onboarding/character";
}
