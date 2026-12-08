"use client";       // 90% of this is pulled from the doubleClickGuard in LoginMenu. I've had the universal half done for a while

import { useRef, useState, type ComponentProps, type RefObject } from "react";
import { ClipLoader } from "react-spinners";

type LoadingAction = () => void | Promise<void>;

export function useDoubleClickGuard() {
  const running = useRef(false);
  const loadingDialog = useRef<HTMLDialogElement>(null);
  const [loadingText, setLoadingText] = useState<string | null>(null);

  async function doubleClickGuard(action: LoadingAction, message = "Loading...") {
    const dialog = loadingDialog.current;
    if (!dialog || running.current) return;

    running.current = true;
    setLoadingText(message);

    try {
      dialog.showModal();
      await action();
    } catch (error) {
      console.error("Button action failed", error);
    } finally {
      dialog.close();
      running.current = false;
      setLoadingText(null);
    }
  }

  return { doubleClickGuard, loadingDialog, loadingText };
}

export function GuardLoadingDialog({
  dialogRef,
  loadingText,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  loadingText: string;
}) {
  return (
    <dialog
      ref={dialogRef}
      aria-label={loadingText}
      onCancel={(event) => event.preventDefault()}
      className="m-auto rounded-lg border p-5 backdrop:bg-black/50"
    >
      <div role="status" className="flex items-center gap-3">
        <ClipLoader size={22} color="currentColor" aria-hidden="true" />
        <span>{loadingText}</span>
      </div>
    </dialog>
  );
}

type UniversalDoubleClickGuardProps = Omit<ComponentProps<"button">, "onClick" | "type"> & {
  action: LoadingAction;
  loadingText?: string;
};

export default function UniversalDoubleClickGuard({
  action,
  loadingText = "Loading...",
  children,
  disabled,
  ...buttonProps
}: UniversalDoubleClickGuardProps) {
  const { doubleClickGuard, loadingDialog, loadingText: activeText } = useDoubleClickGuard();

  return (
    <>
      <button
        {...buttonProps}
        type="button"
        disabled={disabled || activeText !== null}
        onClick={() => doubleClickGuard(action, loadingText)}
      >
        {children}
      </button>

      <GuardLoadingDialog dialogRef={loadingDialog} loadingText={activeText ?? loadingText} />
    </>
  );
}
