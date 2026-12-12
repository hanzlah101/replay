import { createContext, use } from "react";

interface MeetingSearch {
  /** What the search box shows, updated on every keystroke. */
  value: string;
  setValue: (value: string) => void;
  /** `value`, debounced: what the meetings list searches for. */
  query: string;
}

export const MeetingSearchContext = createContext<MeetingSearch | null>(null);

/** The meeting search shared by the toolbar's search box and the meetings list. */
export const useMeetingSearch = () => {
  const search = use(MeetingSearchContext);
  if (!search) {
    throw new Error("useMeetingSearch needs a MeetingSearchProvider.");
  }
  return search;
};
