import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import type { ReactNode } from "react";

import { EmptyMedia } from "@/components/ui/empty";

interface PermissionRowProps {
  icon: IconSvgElement;
  title: string;
  description: string;
  granted: boolean;
  /** What the user can do while it isn't granted: allow, or open System Settings. */
  action: ReactNode;
  /** Shown under the row while it isn't granted. */
  hint?: ReactNode;
}

/** One permission on the permissions screen: what it's for, and whether it's granted. */
export const PermissionRow = ({
  icon,
  title,
  description,
  granted,
  action,
  hint,
}: PermissionRowProps) => (
  <li className="bg-card shadow-skeuo inset-ring-border flex flex-col gap-3 rounded-xl p-4 inset-ring">
    <div className="flex items-center gap-4">
      <EmptyMedia variant="icon" className="mb-0 size-10">
        <HugeiconsIcon icon={icon} className="size-5" />
      </EmptyMedia>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-muted-foreground text-sm text-pretty">
          {description}
        </p>
      </div>
      {/* A fixed width for every state, so the text never rewraps. */}
      <div className="flex w-30 shrink-0 justify-end">
        {granted ? (
          <span className="text-primary inline-flex items-center gap-1.5 text-sm font-medium">
            <HugeiconsIcon
              icon={CheckmarkCircle02Icon}
              aria-hidden="true"
              className="size-5"
            />
            Allowed
          </span>
        ) : (
          action
        )}
      </div>
    </div>
    {granted || hint === undefined ? null : (
      <p className="text-muted-foreground pl-14 text-xs text-pretty">{hint}</p>
    )}
  </li>
);
