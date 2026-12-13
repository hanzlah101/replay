import { ComputerVideoIcon, Mic01Icon } from "@hugeicons/core-free-icons";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import signInArt from "@/assets/auth/sign-in.webp";
import logoTile from "@/assets/logo-tile.svg";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/field";
import { IS_MACOS } from "@/lib/platform";
import { ArtPanel } from "@/modules/common/components/art-panel";
import { PermissionRow } from "@/modules/onboarding/components/permission-row";
import {
  hasRequestedScreen,
  markScreenRequested,
} from "@/modules/onboarding/lib/onboarding";
import {
  getPermissions,
  hasPermissions,
  openPrivacySettings,
  relaunch,
  requestMicrophone,
  requestScreen,
} from "@/modules/onboarding/lib/permissions";
import type {
  Permissions,
  PrivacyPane,
} from "@/modules/onboarding/lib/permissions";
import {
  ADVANCE_DELAY_MS,
  PERMISSIONS_POLL_MS,
} from "@/modules/onboarding/onboarding.constants";

const sameAccess = (a: Permissions, b: Permissions) =>
  a.microphone === b.microphone && a.screen === b.screen;

/** Where the microphone switch lives, if it's off. */
const MICROPHONE_HINT = IS_MACOS
  ? "Microphone access is off. In System Settings, turn on Replay under Privacy & Security → Microphone."
  : "Microphone access is off. In Settings → Privacy & security → Microphone, turn on Microphone access and Let desktop apps access your microphone.";

/**
 * Replay can't record without the microphone and, on macOS, Screen & System
 * Audio Recording, so this screen blocks until they're on. It rechecks while
 * the user is in the system's settings and moves on by itself once they're
 * granted. Windows only lands here when Settings turned the microphone off;
 * Linux never does.
 */
export const PermissionsPage = () => {
  const navigate = useNavigate();
  const [permissions, setPermissions] = useState<Permissions>();
  const [screenRequested, setScreenRequested] = useState(hasRequestedScreen);
  const [pending, setPending] = useState<PrivacyPane>();
  const [error, setError] = useState<string>();
  const isReady = permissions !== undefined && hasPermissions(permissions);

  useEffect(() => {
    let isActive = true;
    const check = async () => {
      const next = await getPermissions();
      if (isActive) {
        setPermissions((current) =>
          current !== undefined && sameAccess(current, next) ? current : next
        );
      }
    };
    void check();
    const timer = setInterval(() => {
      void check();
    }, PERMISSIONS_POLL_MS);
    return () => {
      isActive = false;
      clearInterval(timer);
    };
  }, []);

  // The root guard sends the user on: to sign-in, their organization or home.
  const goOn = async () => {
    await navigate({ replace: true, to: "/", viewTransition: true });
  };

  // Hold both checkmarks on screen for a moment, then move on.
  useEffect(() => {
    const timer = isReady
      ? setTimeout(() => {
          void navigate({ replace: true, to: "/", viewTransition: true });
        }, ADVANCE_DELAY_MS)
      : undefined;
    return () => {
      clearTimeout(timer);
    };
  }, [isReady, navigate]);

  const run = async (pane: PrivacyPane, action: () => Promise<unknown>) => {
    setPending(pane);
    setError(undefined);
    try {
      await action();
      setPermissions(await getPermissions());
    } catch (error_) {
      setError(String(error_));
    }
    setPending(undefined);
  };

  if (permissions === undefined) {
    return null;
  }

  const allowMicrophone = async () => {
    await run("microphone", async () =>
      permissions.microphone === "undetermined"
        ? await requestMicrophone()
        : await openPrivacySettings("microphone")
    );
  };

  // Always ask macOS first: it prompts only when it has no answer on record
  // (first run, or after `tccutil reset`), and asking is what lists Replay in
  // System Settings. Once asked, only System Settings can grant it, so open it.
  const allowScreen = async () => {
    await run("screen", async () => {
      await requestScreen();
      if (screenRequested) {
        await openPrivacySettings("screen");
      }
      markScreenRequested();
      setScreenRequested(true);
    });
  };

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <ArtPanel
        art={signInArt}
        title={
          IS_MACOS
            ? "Two switches, and you're set."
            : "One switch, and you're set."
        }
        body="Replay hears you through the microphone and the call through system audio, so both sides land in the transcript."
      />
      <section className="flex flex-col items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-lg flex-col gap-8">
          <img src={logoTile} alt="" className="size-12" />
          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              Let Replay hear your meetings
            </h1>
            <p className="text-muted-foreground text-sm text-pretty">
              Replay needs {IS_MACOS ? "both" : "it"} to record, and uses{" "}
              {IS_MACOS ? "them" : "it"} only while you record.
            </p>
          </div>
          <ul className="flex flex-col gap-3">
            <PermissionRow
              icon={Mic01Icon}
              title="Microphone"
              description="Your side of the call."
              granted={permissions.microphone === "granted"}
              action={
                <Button
                  variant={
                    permissions.microphone === "undetermined"
                      ? "default"
                      : "outline"
                  }
                  loading={pending === "microphone"}
                  onClick={() => {
                    void allowMicrophone();
                  }}
                >
                  {permissions.microphone === "undetermined"
                    ? "Allow"
                    : "Open Settings"}
                </Button>
              }
              hint={
                permissions.microphone === "denied"
                  ? MICROPHONE_HINT
                  : undefined
              }
            />
            {IS_MACOS ? (
              <PermissionRow
                icon={ComputerVideoIcon}
                title="Screen & System Audio Recording"
                description="Their side of the call, and recap clips."
                granted={permissions.screen === "granted"}
                action={
                  <Button
                    variant={screenRequested ? "outline" : "default"}
                    loading={pending === "screen"}
                    onClick={() => {
                      void allowScreen();
                    }}
                  >
                    {screenRequested ? "Open Settings" : "Allow"}
                  </Button>
                }
                hint={
                  screenRequested ? (
                    <>
                      Turn on Replay under Screen &amp; System Audio Recording.
                      macOS applies it after a restart:{" "}
                      <Button
                        variant="link"
                        size="xs"
                        onClick={() => {
                          void relaunch();
                        }}
                      >
                        relaunch Replay
                      </Button>
                      .
                    </>
                  ) : undefined
                }
              />
            ) : null}
          </ul>
          <FormAlert message={error} />
          <Button
            size="xl"
            className="w-full"
            disabled={!isReady}
            onClick={() => {
              void goOn();
            }}
          >
            {isReady ? "All set" : "Continue"}
          </Button>
        </div>
      </section>
    </main>
  );
};
