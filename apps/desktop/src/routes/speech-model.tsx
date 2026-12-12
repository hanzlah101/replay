import { createFileRoute } from "@tanstack/react-router";

import { requireMissingSpeechModel } from "@/modules/onboarding/lib/guards";
import { SpeechModelPage } from "@/modules/onboarding/pages/speech-model-page";

export const Route = createFileRoute("/speech-model")({
  beforeLoad: requireMissingSpeechModel,
  component: SpeechModelPage,
});
