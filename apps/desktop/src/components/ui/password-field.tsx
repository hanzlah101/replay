import {
  LockPasswordIcon,
  ViewIcon,
  ViewOffSlashIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRef, useState } from "react";
import type { ComponentProps } from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

const iconClassName =
  "absolute inset-0 size-full transition-[opacity,scale,filter] duration-200 ease-out motion-reduce:transition-none";
const hiddenIconClassName = "scale-50 opacity-0 blur-xs";

/** A password input with a lock icon and a show/hide toggle at its trailing edge. */
const PasswordField = ({
  className,
  placeholder = "••••••••",
  ...props
}: Omit<ComponentProps<typeof InputGroupInput>, "type">) => {
  const [isVisible, setIsVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const toggleVisibility = () => {
    setIsVisible((visible) => !visible);

    const input = inputRef.current;

    if (input === null) {
      return;
    }

    const { selectionEnd, selectionStart } = input;

    // Changing `type` re-renders the input; restore focus and the caret after.
    requestAnimationFrame(() => {
      input.focus();

      if (selectionStart !== null && selectionEnd !== null) {
        input.setSelectionRange(selectionStart, selectionEnd);
      }
    });
  };

  return (
    <InputGroup data-slot="password-field" className={className}>
      <InputGroupInput
        ref={inputRef}
        type={isVisible ? "text" : "password"}
        placeholder={placeholder}
        {...props}
      />
      <InputGroupAddon>
        <HugeiconsIcon icon={LockPasswordIcon} aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          aria-label={isVisible ? "Hide password" : "Show password"}
          aria-pressed={isVisible}
          // Like React Aria's `preventFocusOnPress`: a pointer press keeps
          // focus (and the caret) in the input instead of moving it here.
          onMouseDown={(event) => {
            event.preventDefault();
          }}
          // Base UI has no `onPress`; `onClick` already covers pointer,
          // touch, Enter and Space.
          onClick={toggleVisibility}
        >
          {/* Both icons stay mounted so the swap can cross-fade. */}
          <span className="relative size-4">
            <HugeiconsIcon
              icon={ViewIcon}
              aria-hidden="true"
              className={cn(iconClassName, isVisible && hiddenIconClassName)}
            />
            <HugeiconsIcon
              icon={ViewOffSlashIcon}
              aria-hidden="true"
              className={cn(iconClassName, !isVisible && hiddenIconClassName)}
            />
          </span>
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
};

export { PasswordField };
