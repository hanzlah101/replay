import { Outlet, useLocation } from "@tanstack/react-router";
import { ViewTransition, useDeferredValue } from "react";

import forgotPasswordArt from "@/assets/auth/forgot-password.webp";
import signInArt from "@/assets/auth/sign-in.webp";
import signUpArt from "@/assets/auth/sign-up.webp";
import logoTile from "@/assets/logo-tile.svg";
import { ArtPanel } from "@/modules/common/components/art-panel";

/** The artwork and caption beside each auth screen. */
const SCENES = {
  "/forgot-password": {
    art: forgotPasswordArt,
    body: "Reset it in a minute and pick up where your last meeting left off.",
    title: "Locked out? It happens.",
  },
  "/sign-in": {
    art: signInArt,
    body: "Notes, recap videos and tickets from every call, made on your Mac. Nothing leaves it.",
    title: "Every meeting, to go.",
  },
  "/sign-up": {
    art: signUpArt,
    body: "Live transcripts and AI notes run on-device. No cloud, no meeting bot.",
    title: "Your meetings stay yours.",
  },
} as const;

type ScenePath = keyof typeof SCENES;

const isScenePath = (path: string): path is ScenePath => path in SCENES;

// Decode every scene up front, so a switch never waits on (or flashes) an
// image that hasn't loaded.
for (const { art } of Object.values(SCENES)) {
  const image = new Image();
  image.src = art;
  void image.decode().catch(() => null);
}

/** Sign-in, sign-up and password reset: the screen's art on the left, its form on the right. */
export const AuthLayout = () => {
  const pathname = useLocation({ select: (location) => location.pathname });
  // React's <ViewTransition> only animates updates made in a transition.
  // TanStack Router publishes the location synchronously, so the panel follows
  // a deferred copy of it: React renders that update as a transition, and the
  // panel cross-fades instead of cutting.
  const scenePath = useDeferredValue(pathname);
  const scene = SCENES[isScenePath(scenePath) ? scenePath : "/sign-in"];

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      {/* The whole panel (art, scrim and caption) is one snapshot, so the
          caption fades with its image instead of being covered by it. */}
      <ViewTransition update="auth-art">
        <ArtPanel art={scene.art} title={scene.title} body={scene.body} />
      </ViewTransition>
      <section className="flex flex-col items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <img src={logoTile} alt="Replay" className="size-12 self-center" />
          <Outlet />
        </div>
        {/* Clerk mounts its bot-protection challenge here during sign-up. */}
        <div id="clerk-captcha" />
      </section>
    </main>
  );
};
