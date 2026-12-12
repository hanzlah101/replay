import { useSyncExternalStore } from "react";

import {
  getSpeechModel,
  subscribeSpeechModel,
} from "@/modules/onboarding/lib/speech-model";

/** The speech model's state: checking, missing, downloading (with progress), ready or failed. */
export const useSpeechModel = () =>
  useSyncExternalStore(subscribeSpeechModel, getSpeechModel);
