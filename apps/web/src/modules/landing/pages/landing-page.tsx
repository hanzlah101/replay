import { MotionConfig } from "motion/react";

import { Closing } from "@/modules/landing/components/closing";
import { Faq } from "@/modules/landing/components/faq";
import { Features } from "@/modules/landing/components/features";
import { Header } from "@/modules/landing/components/header";
import { Hero } from "@/modules/landing/components/hero";
import { Pricing } from "@/modules/landing/components/pricing";
import { Privacy } from "@/modules/landing/components/privacy";
import { SignalPaths } from "@/modules/landing/components/signal-paths";

export const LandingPage = () => (
  <MotionConfig reducedMotion="user">
    <Header />
    <main>
      <Hero />
      <SignalPaths />
      <Features />
      <Privacy />
      <Pricing />
      <Faq />
    </main>
    <Closing />
  </MotionConfig>
);
