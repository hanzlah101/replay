import { WAVEFORM_PEAKS_MAX } from "@/server/modules/meetings/meetings.schemas";
import type { MeetingWaveform } from "@/server/modules/meetings/meetings.schemas";

/** A whisper (-40 dBFS): quieter audio is drawn as quiet, not stretched. */
const QUIET_PEAK = 0.01;

/**
 * The outline of a 16-bit PCM WAV (what Gemini TTS returns), computed the
 * way the desktop recorder does it (`recorder.rs`): the loudest sample of
 * every 10 ms, pooled to at most `WAVEFORM_PEAKS_MAX` values, measured
 * against the 95th percentile and square-rooted so quiet speech still shows.
 */
export const waveformOfWav = (wav: Uint8Array): MeetingWaveform => {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  let channels = 1;
  let sampleRate = 0;
  let data: DataView | undefined;
  // RIFF chunks after the 12-byte header: a 4-byte id, a 4-byte size, the body.
  for (let offset = 12; offset + 8 <= view.byteLength;) {
    const id = String.fromCodePoint(...wav.subarray(offset, offset + 4));
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (id === "fmt ") {
      if (view.getUint16(body + 14, true) !== 16) {
        throw new Error("Only 16-bit WAV is supported.");
      }
      channels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
    } else if (id === "data") {
      const length = Math.min(size, view.byteLength - body);
      data = new DataView(wav.buffer, wav.byteOffset + body, length);
    }
    offset = body + size + (size % 2);
  }
  if (data === undefined || sampleRate === 0) {
    throw new Error("Not a WAV file with audio.");
  }

  const frames = Math.floor(data.byteLength / 2 / channels);
  const window = sampleRate / 100;
  const windows: number[] = [];
  let loudest = 0;
  for (let frame = 0; frame < frames; frame += 1) {
    for (let channel = 0; channel < channels; channel += 1) {
      const sample = data.getInt16((frame * channels + channel) * 2, true);
      loudest = Math.max(loudest, Math.abs(sample) / 32_768);
    }
    if ((frame + 1) % window === 0 || frame === frames - 1) {
      windows.push(loudest);
      loudest = 0;
    }
  }

  const count = Math.min(windows.length, WAVEFORM_PEAKS_MAX);
  const pooled = Array.from({ length: count }, (_, index) =>
    Math.max(
      ...windows.slice(
        Math.floor((index * windows.length) / count),
        Math.floor(((index + 1) * windows.length) / count)
      )
    )
  );
  // oxlint-disable-next-line unicorn/no-array-sort -- sorts a copy; the TS lib target predates toSorted
  const sorted = [...pooled].sort((a, b) => a - b);
  const reference = Math.max(
    sorted[Math.floor((sorted.length * 95) / 100)] ?? QUIET_PEAK,
    QUIET_PEAK
  );
  return {
    durationSeconds: frames / sampleRate,
    peaks: pooled.map(
      (peak) =>
        Math.round(Math.sqrt(Math.min(peak / reference, 1)) * 1000) / 1000
    ),
  };
};
