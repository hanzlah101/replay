import {
  Outlet,
  createFileRoute,
  redirect,
  useLocation,
} from "@tanstack/react-router";
import { ViewTransition, useDeferredValue } from "react";

import forgotPasswordArt from "@/assets/auth/forgot-password.webp";
import signInArt from "@/assets/auth/sign-in.webp";
import signUpArt from "@/assets/auth/sign-up.webp";
import logoTile from "@/assets/logo-tile.svg";

/** The artwork and caption beside each auth screen. */
const scenes = {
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

type ScenePath = keyof typeof scenes;

const isScenePath = (path: string): path is ScenePath => path in scenes;

// Decode every scene up front, so a switch never waits on (or flashes) an
// image that hasn't loaded.
for (const { art } of Object.values(scenes)) {
  const image = new Image();
  image.src = art;
  void image.decode().catch(() => null);
}

const AuthLayout = () => {
  const pathname = useLocation({ select: (location) => location.pathname });
  // React's <ViewTransition> only animates updates made in a transition.
  // TanStack Router publishes the location synchronously, so the panel follows
  // a deferred copy of it: React renders that update as a transition, and the
  // panel cross-fades instead of cutting.
  const scenePath = useDeferredValue(pathname);
  const scene = scenes[isScenePath(scenePath) ? scenePath : "/sign-in"];

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      {/* The whole panel (art, scrim and caption) is one snapshot, so the
          caption fades with its image instead of being covered by it. */}
      <ViewTransition update="auth-art">
        <aside className="bg-scrim text-scrim-foreground relative m-3 hidden overflow-hidden rounded-2xl lg:block">
          <img
            src={scene.art}
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
          <div className="from-scrim via-scrim/50 absolute inset-0 bg-linear-to-t to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex max-w-md flex-col gap-3 p-10">
            <h2 className="text-3xl font-semibold tracking-tight text-balance">
              {scene.title}
            </h2>
            <p className="text-scrim-foreground/75 text-base text-pretty">
              {scene.body}
            </p>
          </div>
        </aside>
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

// Sign-in, sign-up and password reset are only for signed-out users.
export const Route = createFileRoute("/_auth")({
  beforeLoad: ({ context }) => {
    if (context.auth.isSignedIn) {
      redirect({ replace: true, throw: true, to: "/" });
    }
  },
  component: AuthLayout,
});
