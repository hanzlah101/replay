import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";

import { EmptyMedia } from "@/components/ui/empty";

/** Three icon tiles fanned out, the middle one raised: art for an empty state's header. */
export const TileFan = ({
  icons: [left, middle, right],
}: {
  icons: [IconSvgElement, IconSvgElement, IconSvgElement];
}) => (
  <div aria-hidden="true" className="mb-3 flex items-center">
    <EmptyMedia
      variant="icon"
      className="mb-0 translate-x-2 translate-y-1.5 -rotate-8"
    >
      <HugeiconsIcon icon={left} />
    </EmptyMedia>
    <EmptyMedia variant="icon" className="z-10 mb-0 size-14">
      <HugeiconsIcon icon={middle} />
    </EmptyMedia>
    <EmptyMedia
      variant="icon"
      className="mb-0 -translate-x-2 translate-y-1.5 rotate-8"
    >
      <HugeiconsIcon icon={right} />
    </EmptyMedia>
  </div>
);
