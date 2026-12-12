const pad = (value: number) => String(value).padStart(2, "0");

/** "4:05" or "1:04:05": a moment in a recording, or how long it runs. */
export const formatClock = (totalSeconds: number) => {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = pad(seconds % 60);
  return hours > 0 ? `${hours}:${pad(minutes)}:${rest}` : `${minutes}:${rest}`;
};

/** "45 sec", "12 min" or "1 hr 4 min": how long a recording runs, in words. */
export const formatDuration = (totalSeconds: number) => {
  if (totalSeconds < 60) {
    return `${Math.max(1, Math.round(totalSeconds))} sec`;
  }
  const minutes = Math.round(totalSeconds / 60);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const rest = minutes % 60;
  const hours = `${Math.floor(minutes / 60)} hr`;
  return rest === 0 ? hours : `${hours} ${rest} min`;
};

const DAY_MS = 86_400_000;

/** The first moment of the local calendar day `time` falls on. */
export const startOfDay = (time: number | Date) => {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

/** How many calendar days `date` is from today: -1 is yesterday, 1 tomorrow. */
const daysFromToday = (date: Date, now: number) =>
  Math.round((startOfDay(date) - startOfDay(now)) / DAY_MS);

const RELATIVE = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const DAY = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "long",
  weekday: "long",
});
const DAY_AND_YEAR = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "long",
  weekday: "long",
  year: "numeric",
});

/** "Today", "Yesterday", "Tomorrow", or "Thursday, December 10" (with the year when it isn't this one). */
export const formatDay = (date: Date, now: number) => {
  const days = daysFromToday(date, now);
  if (Math.abs(days) <= 1) {
    const label = RELATIVE.format(days, "day");
    return label.charAt(0).toUpperCase() + label.slice(1);
  }
  const isThisYear = date.getFullYear() === new Date(now).getFullYear();
  return (isThisYear ? DAY : DAY_AND_YEAR).format(date);
};

/** "now", "in 12 minutes", "in 3 hours", "tomorrow", "in 6 days"; in the past, "5 minutes ago". */
export const formatRelative = (date: Date, now: number) => {
  const minutes = Math.round((date.getTime() - now) / 60_000);
  if (minutes === 0) {
    return "now";
  }
  if (Math.abs(minutes) < 60) {
    return RELATIVE.format(minutes, "minute");
  }
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) {
    return RELATIVE.format(hours, "hour");
  }
  return RELATIVE.format(daysFromToday(date, now), "day");
};

export const TIME = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});
