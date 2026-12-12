import { useState } from "react";
import type { ReactNode } from "react";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { MeetingSearchContext } from "@/modules/meetings/hooks/use-meeting-search";
import { SEARCH_DEBOUNCE_MS } from "@/modules/meetings/meetings.constants";

/** Holds the meeting search for everything below it: the toolbar writes it, the meetings list reads it. */
export const MeetingSearchProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [value, setValue] = useState("");
  const query = useDebouncedValue(value.trim(), SEARCH_DEBOUNCE_MS);

  return (
    <MeetingSearchContext value={{ query, setValue, value }}>
      {children}
    </MeetingSearchContext>
  );
};
