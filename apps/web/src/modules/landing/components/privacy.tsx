const ROWS = [
  {
    text: "Your microphone and the meeting's sound, as separate tracks while you record. When the call ends they're mixed into one recording, uploaded, and the copy on your Mac is deleted.",
    where: "On your Mac",
  },
  {
    text: "The speech model for live transcription on your Mac, downloaded once during setup. Nothing is sent back.",
    where: "Also on your Mac",
  },
  {
    text: "The recording, in a private bucket. Only the meeting's members can play it, through links that expire within hours.",
    where: "In private storage",
  },
  {
    text: "The recording and the names of the people invited, sent from our server to the model that writes the notes, so owners are named as they were addressed. Its key never reaches your Mac.",
    where: "For the notes",
  },
  {
    text: "A bot in your call. A public link to your recording. Anyone outside the meeting seeing it.",
    where: "Never",
  },
] as const;

export const Privacy = () => (
  <section
    aria-labelledby="privacy-title"
    className="mx-auto grid max-w-6xl gap-12 px-4 py-24 sm:px-8 sm:py-32 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20"
    id="privacy"
  >
    <div>
      <h2
        className="font-display-tight text-title font-bold text-balance"
        id="privacy-title"
      >
        What leaves your Mac, and who sees it.
      </h2>
      <p className="text-muted-foreground mt-5 max-w-md text-lg text-pretty">
        A meeting belongs to the people in it. Here is exactly where its
        recording goes.
      </p>
    </div>
    <dl className="divide-line border-line divide-y border-y">
      {ROWS.map(({ text, where }) => (
        <div
          className="grid gap-2 py-6 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-8"
          key={where}
        >
          <dt className="text-fg font-medium">{where}</dt>
          <dd className="text-muted-foreground text-pretty">{text}</dd>
        </div>
      ))}
    </dl>
  </section>
);
