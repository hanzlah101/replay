const TIMESTAMP = /^(?:(?<hours>\d+):)?(?<minutes>\d+):(?<seconds>\d{2})$/u;
/** A moment this far past the end is still the end, not a mistake. */
const END_TOLERANCE_SECONDS = 2;

const pad = (value: number) => String(value).padStart(2, "0");

/** Seconds as the "MM:SS" (or "H:MM:SS") the model is asked to answer in. */
export const formatTimestamp = (totalSeconds: number) => {
  const seconds = Math.round(totalSeconds);
  const clock = `${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
  return seconds >= 3600 ? `${Math.floor(seconds / 3600)}:${clock}` : clock;
};

/**
 * The seconds a model's "MM:SS" or "H:MM:SS" stands for. Null when it isn't
 * a timestamp or lies past the recording's end, so a made-up moment never
 * becomes a link that seeks nowhere.
 */
export const parseTimestamp = (
  value: string | null,
  durationSeconds: number | null
) => {
  const parts = value === null ? undefined : TIMESTAMP.exec(value.trim());
  if (!parts?.groups) {
    return null;
  }
  const { hours = "0", minutes = "0", seconds = "0" } = parts.groups;
  const total = Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
  const isPastEnd =
    durationSeconds !== null && total > durationSeconds + END_TOLERANCE_SECONDS;
  return isPastEnd ? null : total;
};
