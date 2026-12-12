import type { MeetingWaveform } from "@server/modules/meetings/meetings.schemas";
import { useEffect, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import HoverPlugin from "wavesurfer.js/dist/plugins/hover.esm.js";

import { formatClock } from "@/modules/meetings/lib/format";

/** The speeds the speed button steps through. */
const RATES = [1, 1.25, 1.5, 2];
/** A recording with no stored waveform draws as a flat line. */
const FLAT_PEAKS = [0, 0];

export interface PlayerSource {
  /** A presigned URL of the recording. */
  src: string;
  waveform: MeetingWaveform | null;
}

interface PlayerState {
  /** `failed` when the audio couldn't be loaded, such as an expired link. */
  status: "ready" | "failed";
  isPlaying: boolean;
  /** Whole seconds played. */
  seconds: number;
  /** The recording's length in seconds; 0 until it's known. */
  duration: number;
  rate: number;
}

/**
 * The player that's playing, if any. Only one plays at a time: starting
 * another (the recap while the recording plays) pauses this one.
 */
let playing: WaveSurfer | null = null;

/** A play request that a pause interrupted isn't a failure. */
const isInterrupted = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";

/**
 * A meeting's recording as a waveform that plays (wavesurfer.js). The
 * waveform is drawn from the stored peaks, so nothing is downloaded until
 * play is pressed.
 *
 * Attach `containerRef` to the element that holds the waveform, and
 * `waveColorRef` and `progressColorRef` to elements whose text color is the
 * color of the bars still to play and of the ones played: a canvas can't
 * read tokens, so the colors are read from those and again when the theme
 * changes. `height` is the waveform's height in pixels.
 */
export const useMeetingPlayer = (
  initial: PlayerSource,
  { height = 56 }: { height?: number } = {}
) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const waveColorRef = useRef<HTMLSpanElement>(null);
  const progressColorRef = useRef<HTMLSpanElement>(null);
  const player = useRef<WaveSurfer | null>(null);
  // What the player loaded. Every refetch of the meeting brings a new
  // presigned URL for the same recording; loading it would restart playback,
  // so the first one stays until `reload`.
  const [source, setSource] = useState(initial);
  const [state, setState] = useState<PlayerState>({
    duration: initial.waveform?.durationSeconds ?? 0,
    isPlaying: false,
    rate: 1,
    seconds: 0,
    status: "ready",
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      throw new Error("The player's containerRef isn't attached.");
    }
    const colors = () => ({
      progressColor: getComputedStyle(progressColorRef.current ?? container)
        .color,
      waveColor: getComputedStyle(waveColorRef.current ?? container).color,
    });
    const wavesurfer = WaveSurfer.create({
      ...colors(),
      barGap: 2,
      barMinHeight: 2,
      barRadius: 2,
      barWidth: 2,
      container,
      cursorWidth: 0,
      dragToSeek: true,
      duration: source.waveform?.durationSeconds,
      height,
      peaks: [source.waveform?.peaks ?? FLAT_PEAKS],
      plugins: [HoverPlugin.create({ formatTimeCallback: formatClock })],
      url: source.src,
    });
    player.current = wavesurfer;

    // `timeupdate` fires on every frame; the page only needs whole seconds.
    let lastSecond = 0;
    wavesurfer.on("timeupdate", (time) => {
      const seconds = Math.floor(time);
      if (seconds !== lastSecond) {
        lastSecond = seconds;
        setState((current) => ({ ...current, seconds }));
      }
    });
    wavesurfer.on("ready", (duration) => {
      setState((current) => ({ ...current, duration, status: "ready" }));
    });
    wavesurfer.on("play", () => {
      if (playing !== wavesurfer) {
        playing?.pause();
        playing = wavesurfer;
      }
      setState((current) => ({ ...current, isPlaying: true }));
    });
    wavesurfer.on("pause", () => {
      setState((current) => ({ ...current, isPlaying: false }));
    });
    wavesurfer.on("error", () => {
      setState((current) => ({
        ...current,
        isPlaying: false,
        status: "failed",
      }));
    });

    // next-themes switches themes by changing the class on <html>.
    const theme = new MutationObserver(() => {
      wavesurfer.setOptions(colors());
    });
    theme.observe(document.documentElement, { attributeFilter: ["class"] });

    return () => {
      theme.disconnect();
      if (playing === wavesurfer) {
        playing = null;
      }
      wavesurfer.destroy();
      player.current = null;
    };
  }, [source, height]);

  const fail = (error: unknown) => {
    if (!isInterrupted(error)) {
      setState((current) => ({
        ...current,
        isPlaying: false,
        status: "failed",
      }));
    }
  };

  return {
    containerRef,
    /** Steps to the next playback speed, keeping the pitch. */
    cycleRate: () => {
      const rate = RATES[(RATES.indexOf(state.rate) + 1) % RATES.length] ?? 1;
      player.current?.setPlaybackRate(rate, true);
      setState((current) => ({ ...current, rate }));
    },
    /** Jumps to `seconds` and plays from there. */
    playFrom: (seconds: number) => {
      player.current?.setTime(seconds);
      player.current?.play().catch(fail);
    },
    progressColorRef,
    /** Loads the recording again, from a fresh URL. */
    reload: (fresh: PlayerSource) => {
      setState((current) => ({ ...current, seconds: 0, status: "ready" }));
      setSource(fresh);
    },
    /** Jumps to `seconds` without changing whether it plays. */
    seek: (seconds: number) => {
      player.current?.setTime(seconds);
    },
    /** Moves `seconds` forward, or back when negative. */
    skip: (seconds: number) => {
      player.current?.skip(seconds);
    },
    state,
    toggle: () => {
      player.current?.playPause().catch(fail);
    },
    waveColorRef,
  };
};

export type MeetingPlayerControls = ReturnType<typeof useMeetingPlayer>;
