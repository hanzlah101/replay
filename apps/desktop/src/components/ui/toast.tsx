import { Toast } from "@base-ui/react/toast";
import { AlertCircleIcon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ReactNode } from "react";

/**
 * The app's one toast queue. Add to it from anywhere, React or not:
 * `toastManager.add({ title, type: "error" })`.
 */
const toastManager = Toast.createToastManager();

/** The toasts on screen, stacked in the window's bottom-right corner. */
const ToastList = () => {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      className="bg-popover text-popover-foreground shadow-overlay inset-ring-border relative flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm inset-ring transition-[opacity,translate] duration-200 ease-out data-ending-style:translate-y-2 data-ending-style:opacity-0 data-limited:hidden data-starting-style:translate-y-2 data-starting-style:opacity-0 motion-reduce:transition-none"
    >
      {toast.type === "error" ? (
        <HugeiconsIcon
          icon={AlertCircleIcon}
          aria-hidden="true"
          strokeWidth={2}
          className="text-destructive mt-0.5 size-4 shrink-0"
        />
      ) : null}
      <Toast.Content className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Toast.Title className="font-medium text-pretty" />
        <Toast.Description className="text-muted-foreground text-pretty" />
      </Toast.Content>
      <Toast.Close
        aria-label="Dismiss"
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/40 -mt-0.5 -mr-1 flex size-6 shrink-0 items-center justify-center rounded-md transition-colors duration-150 outline-none focus-visible:ring-3"
      >
        <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" />
      </Toast.Close>
    </Toast.Root>
  ));
};

/** Wraps the app once, so anything can raise a toast through `toastManager`. */
const ToastProvider = ({ children }: { children: ReactNode }) => (
  <Toast.Provider toastManager={toastManager} limit={3}>
    {children}
    <Toast.Portal>
      {/* Above dialogs (z-50), so an error in one shows over its scrim. */}
      <Toast.Viewport className="fixed right-4 bottom-4 z-60 flex w-90 max-w-[calc(100vw-2rem)] flex-col gap-2 outline-none">
        <ToastList />
      </Toast.Viewport>
    </Toast.Portal>
  </Toast.Provider>
);

export { toastManager, ToastProvider };
