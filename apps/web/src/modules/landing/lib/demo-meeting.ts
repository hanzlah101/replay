// A sample meeting shaped like what Replay writes after a real one: topics
// with start times, decisions, action items with owners, open questions.
// Every moment is seconds into the recording.

export interface Moment {
  text: string;
  at: number;
  owner?: string;
  due?: string;
}

export const DEMO_MEETING = {
  actionItems: [
    {
      at: 455,
      due: "Wednesday",
      owner: "Priya",
      text: "Pull payment-step drop-off by device",
    },
    {
      at: 782,
      due: "Friday",
      owner: "Marco",
      text: "Ship the wallet buttons behind a flag",
    },
    {
      at: 1188,
      owner: "Sam",
      text: "Write the rollout note for support",
    },
  ],
  decisions: [
    { at: 867, text: "Wallet buttons go above the card form" },
    { at: 1205, text: "Launch moves to the 9th" },
  ],
  duration: 1458,
  members: ["Ayesha", "Marco", "Priya", "Daniel", "Sam"],
  openQuestions: [
    { at: 1000, text: "Do wallet payers still see the guest checkout option?" },
  ],
  overview:
    "The checkout beta is stable, but a third of mobile buyers leave on the payment step. The team agreed to put wallet buttons above the card form and moved launch to the 9th so the change ships first.",
  title: "Checkout redesign: weekly sync",
  topics: [
    { start: 0, title: "Where the beta stands" },
    { start: 342, title: "Drop-off on the payment step" },
    { start: 730, title: "Wallet buttons or card form first" },
    { start: 1115, title: "Launch date and owners" },
  ],
} satisfies {
  actionItems: Moment[];
  decisions: Moment[];
  duration: number;
  members: string[];
  openQuestions: Moment[];
  overview: string;
  title: string;
  topics: { start: number; title: string }[];
};

// 75 -> "01:15", the way the app prints moments.
export const formatTime = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = String(Math.floor(whole / 60)).padStart(2, "0");
  return `${minutes}:${String(whole % 60).padStart(2, "0")}`;
};

// The topic playing at `time`: the last one that started at or before it.
export const activeTopicIndex = (
  topics: readonly { start: number }[],
  time: number
) => {
  let found = -1;
  for (const [i, { start }] of topics.entries()) {
    if (start <= time) {
      found = i;
    }
  }
  return found;
};

// Loudness peaks (0-1) that look like speech: syllable bursts riding a slow
// envelope, with short pauses. Seeded, so server and browser draw the same.
export const speechPeaks = (count: number, seed = 7) => {
  let state = seed;
  const random = () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
  return Array.from({ length: count }, (_, i) => {
    const envelope = 0.55 + 0.3 * Math.sin(i / 7) + 0.15 * Math.sin(i / 2.3);
    const pause = random() < 0.07 ? 0.25 : 1;
    const peak = envelope * pause * (0.45 + 0.55 * random());
    return Math.round(Math.min(1, Math.max(0.08, peak)) * 100) / 100;
  });
};
