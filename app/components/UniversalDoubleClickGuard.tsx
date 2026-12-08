"use client";       // 90% of this is pulled from the doubleClickGuard in LoginMenu. I've had the universal half done for a while

import { useRef, useState, type ComponentProps } from "react";
import { ClipLoader } from "react-spinners";

type UniversalDoubleClickGuardProps = Omit<ComponentProps<"button">, "onClick" | "type"> & {
  action: () => void | Promise<void>;
  loadingText?: string;
};

export default function UniversalDoubleClickGuard ({
  action,
  loadingText = "Loading...",
  children,
  disabled,
  ...buttonProps
}: UniversalDoubleClickGuardProps) {
  const running = useRef(false);
  const loadingDialog = useRef<HTMLDialogElement>(null);
  const [loading, setLoading] = useState(false);

  async function doubleClickGuard() {
    const dialog = loadingDialog.current;
    if (!dialog || running.current) return;

    running.current = true;
    setLoading(true);

    try {
      dialog.showModal();
      await action();
    } catch (error) {
      console.error("Button action failed", error);
    } finally {
      dialog.close();
      running.current = false;
      setLoading(false);
    }
  }

  return (
    <>
      <button
        {...buttonProps}
        type="button"
        disabled={disabled || loading}
        onClick={doubleClickGuard}
      >
        {children}
      </button>

      <dialog
        ref={loadingDialog}
        aria-label={loadingText}
        onCancel={(event) => event.preventDefault()}
        className="m-auto rounded-lg border p-5 backdrop:bg-black/50"
      >
        <div role="status" className="flex items-center gap-3">
          <ClipLoader size={22} color="currentColor" aria-hidden="true" />
          <span>{loadingText}</span>
        </div>
      </dialog>
    </>
  );
}