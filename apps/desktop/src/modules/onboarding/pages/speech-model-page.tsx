import {
  AudioWave01Icon,
  CheckmarkCircle02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import speechModelArt from "@/assets/auth/speech-model.webp";
import logoTile from "@/assets/logo-tile.svg";
import { Button } from "@/components/ui/button";
import { EmptyMedia } from "@/components/ui/empty";
import { FormAlert } from "@/components/ui/field";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";
import { ArtPanel } from "@/modules/common/components/art-panel";
import { useSpeechModel } from "@/modules/onboarding/hooks/use-speech-model";
import { downloadSpeechModel } from "@/modules/onboarding/lib/speech-model";
import type { SpeechModel } from "@/modules/onboarding/lib/speech-model";
import { ADVANCE_DELAY_MS } from "@/modules/onboarding/onboarding.constants";

const MEGABYTES = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 0,
  style: "unit",
  unit: "megabyte",
});
const PERCENT = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 0,
  style: "percent",
});

const megabytes = (bytes: number) => MEGABYTES.format(bytes / 1_000_000);

/** The progress bar, or what's happening instead: starting, checking, done or stopped. */
const DownloadStatus = ({ model }: { model: SpeechModel }) => {
  if (model.status === "ready") {
    return (
      <p className="text-primary inline-flex items-center gap-1.5 text-sm font-medium">
        <HugeiconsIcon
          icon={CheckmarkCircle02Icon}
          aria-hidden="true"
          className="size-5"
        />
        Downloaded and checked
      </p>
    );
  }
  if (model.status !== "downloading") {
    return (
      <Progress value={null}>
        <ProgressLabel>
          {model.status === "failed" ? "Download stopped" : "Starting"}
        </ProgressLabel>
      </Progress>
    );
  }

  const { downloadedBytes, totalBytes } = model;
  // Every byte is in: Rust checks the file's SHA-256 before it's used.
  if (downloadedBytes >= totalBytes) {
    return (
      <Progress value={null}>
        <ProgressLabel>Checking the download</ProgressLabel>
      </Progress>
    );
  }
  return (
    <Progress
      value={downloadedBytes}
      max={totalBytes}
      getAriaValueText={() =>
        `${megabytes(downloadedBytes)} of ${megabytes(totalBytes)}`
      }
    >
      <ProgressLabel>Downloading</ProgressLabel>
      <ProgressValue>
        {() =>
          `${megabytes(downloadedBytes)} of ${megabytes(totalBytes)} · ${PERCENT.format(downloadedBytes / totalBytes)}`
        }
      </ProgressValue>
    </Progress>
  );
};

/**
 * Replay transcribes on this computer with Whisper, so the last setup step gets the
 * model: it starts downloading by itself, picks up where it stopped if the app
 * quit, and moves on once the download is checked.
 */
export const SpeechModelPage = () => {
  const navigate = useNavigate();
  const model = useSpeechModel();
  const isReady = model.status === "ready";

  // Start (or rejoin) the download on arrival.
  useEffect(() => {
    void downloadSpeechModel();
  }, []);

  // Hold the checkmark on screen for a moment, then move on.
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

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <ArtPanel
        art={speechModelArt}
        title="Teaching your computer to listen."
        body="A one-time download of Whisper, the speech model behind your live transcripts. Once it lands, both sides of every call become text right on this computer."
      />
      <section className="flex flex-col items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-lg flex-col gap-8">
          <img src={logoTile} alt="" className="size-12" />
          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              Download the speech model
            </h1>
            <p className="text-muted-foreground text-sm text-pretty">
              A one-time download. Replay uses it to transcribe your meetings
              offline, right on this computer.
            </p>
          </div>
          <div className="bg-card shadow-skeuo inset-ring-border flex flex-col gap-4 rounded-xl p-4 inset-ring">
            <div className="flex items-center gap-4">
              <EmptyMedia variant="icon" className="mb-0 size-10">
                <HugeiconsIcon icon={AudioWave01Icon} className="size-5" />
              </EmptyMedia>
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="text-sm font-medium">Whisper large-v3 turbo</p>
                <p className="text-muted-foreground text-sm">
                  {megabytes(874_188_075)} · speech to text, on this computer
                </p>
              </div>
            </div>
            <DownloadStatus model={model} />
          </div>
          <FormAlert
            message={model.status === "failed" ? model.error : undefined}
          />
          {model.status === "failed" ? (
            <Button
              size="xl"
              className="w-full"
              onClick={() => {
                void downloadSpeechModel();
              }}
            >
              Try again
            </Button>
          ) : (
            <Button
              size="xl"
              className="w-full"
              disabled={!isReady}
              onClick={() => {
                void navigate({ replace: true, to: "/", viewTransition: true });
              }}
            >
              {isReady ? "All set" : "Continue"}
            </Button>
          )}
        </div>
      </section>
    </main>
  );
};
