import { Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMatchRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import { useMeetingSearch } from "@/modules/meetings/hooks/use-meeting-search";

/**
 * The toolbar's search box. Typing filters the meetings list (and opens it
 * from any other page). Cmd+K focuses it; Escape clears it, then leaves it.
 */
export const MeetingSearch = () => {
  const { value, setValue } = useMeetingSearch();
  const navigate = useNavigate();
  const matchRoute = useMatchRoute();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <InputGroup size="sm">
      <InputGroupAddon>
        <HugeiconsIcon icon={Search01Icon} aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput
        ref={inputRef}
        type="text"
        enterKeyHint="search"
        aria-label="Search meetings"
        placeholder="Search meetings"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          if (matchRoute({ to: "/" }) === false) {
            void navigate({ to: "/" });
          }
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape") {
            return;
          }
          if (value === "") {
            event.currentTarget.blur();
          } else {
            setValue("");
          }
        }}
      />
      <InputGroupAddon align="inline-end">
        {value === "" ? (
          <Kbd aria-hidden="true">⌘K</Kbd>
        ) : (
          <InputGroupButton
            size="icon-xs"
            aria-label="Clear search"
            onClick={() => {
              setValue("");
              inputRef.current?.focus();
            }}
          >
            <HugeiconsIcon icon={Cancel01Icon} aria-hidden="true" />
          </InputGroupButton>
        )}
      </InputGroupAddon>
    </InputGroup>
  );
};
