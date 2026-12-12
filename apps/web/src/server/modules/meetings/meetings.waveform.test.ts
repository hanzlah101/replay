import assert from "node:assert/strict";
import { test } from "node:test";

import { waveformOfWav } from "@/server/modules/meetings/meetings.waveform";

/** A mono 16-bit WAV of `samples` at 24 kHz, like Gemini TTS returns. */
const wav = (samples: number[]) => {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  bytes.set(new TextEncoder().encode("RIFF"), 0);
  view.setUint32(4, 36 + samples.length * 2, true);
  bytes.set(new TextEncoder().encode("WAVEfmt "), 8);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 24_000, true);
  view.setUint32(28, 48_000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  bytes.set(new TextEncoder().encode("data"), 36);
  view.setUint32(40, samples.length * 2, true);
  for (const [index, sample] of samples.entries()) {
    view.setInt16(44 + index * 2, sample, true);
  }
  return bytes;
};

void test("outlines a WAV: its length and loudness, quiet before loud", () => {
  // One second of silence, then one second at half volume.
  const samples = [
    ...Array.from({ length: 24_000 }, () => 0),
    ...Array.from({ length: 24_000 }, (_, i) =>
      i % 2 === 0 ? 16_384 : -16_384
    ),
  ];
  const { durationSeconds, peaks } = waveformOfWav(wav(samples));
  assert.equal(durationSeconds, 2);
  assert.equal(peaks.length, 200);
  assert.equal(peaks[0], 0);
  assert.equal(peaks.at(-1), 1);
});

void test("caps the outline at 1000 values", () => {
  const samples = Array.from({ length: 24_000 * 15 }, () => 1000);
  assert.equal(waveformOfWav(wav(samples)).peaks.length, 1000);
});
