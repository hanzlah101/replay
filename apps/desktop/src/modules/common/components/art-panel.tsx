import type { ComponentProps } from "react";

interface ArtPanelProps extends ComponentProps<"aside"> {
  art: string;
  title: string;
  body: string;
}

/** The illustrated panel beside a form on wide windows: artwork with a caption over a scrim at the bottom. */
export const ArtPanel = ({ art, title, body, ...props }: ArtPanelProps) => (
  <aside
    className="bg-scrim text-scrim-foreground relative m-3 hidden overflow-hidden rounded-2xl lg:block"
    {...props}
  >
    <img src={art} alt="" className="absolute inset-0 size-full object-cover" />
    <div className="from-scrim via-scrim/50 absolute inset-0 bg-linear-to-t to-transparent" />
    <div className="absolute inset-x-0 bottom-0 flex max-w-md flex-col gap-3 p-10">
      <h2 className="text-3xl font-semibold tracking-tight text-balance">
        {title}
      </h2>
      <p className="text-scrim-foreground/75 text-base text-pretty">{body}</p>
    </div>
  </aside>
);
