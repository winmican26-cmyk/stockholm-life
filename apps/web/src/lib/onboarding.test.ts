import { describe, expect, it } from "vitest";
import { onboardingPathForStep } from "./onboarding";

describe("onboardingPathForStep", () => {
  it("keeps pre-account steps out of the public onboarding loop", () => {
    expect(onboardingPathForStep("age_gate")).toBe("/account");
    expect(onboardingPathForStep("account")).toBe("/account");
  });

  it("routes later onboarding steps to the character shell for M1", () => {
    expect(onboardingPathForStep("character")).toBe("/onboarding/character");
    expect(onboardingPathForStep("birth")).toBe("/onboarding/character");
    expect(onboardingPathForStep("home")).toBe("/onboarding/character");
    expect(onboardingPathForStep("world")).toBe("/onboarding/character");
    expect(onboardingPathForStep(undefined)).toBe("/onboarding/character");
  });
});
