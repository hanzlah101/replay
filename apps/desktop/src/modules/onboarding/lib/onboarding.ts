import {
  ONBOARDED_KEY,
  SCREEN_REQUESTED_KEY,
} from "@/modules/onboarding/onboarding.constants";

/** Whether this computer has seen the welcome screens. */
export const hasOnboarded = () => localStorage.getItem(ONBOARDED_KEY) !== null;

export const markOnboarded = () => {
  localStorage.setItem(ONBOARDED_KEY, "1");
};

/** Whether macOS already showed its one-time screen recording prompt. */
export const hasRequestedScreen = () =>
  localStorage.getItem(SCREEN_REQUESTED_KEY) !== null;

export const markScreenRequested = () => {
  localStorage.setItem(SCREEN_REQUESTED_KEY, "1");
};
