"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Modal } from "caralstable";
import type { Icons } from "iconcaral2";

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  /** "danger" for destructive actions (red button and chip). */
  tone?: "danger" | "warning" | "info";
  icon?: Icons;
}

const TONE: Record<NonNullable<ConfirmOptions["tone"]>, { chip: "danger" | "warning" | "info"; button: "danger" | "warning" | "info"; icon: Icons }> = {
  danger: { chip: "danger", button: "danger", icon: "trash" },
  warning: { chip: "warning", button: "warning", icon: "triangleExclamation" },
  info: { chip: "info", button: "info", icon: "circleInfo" },
};

/**
 * Confirmation with the caral Modal instead of window.confirm:
 * `const [confirm, dialog] = useConfirm()`, render `dialog`, then `if (await confirm({...}))`.
 * Adds what the caral Modal lacks: Escape closes it and focus moves into it.
 */
export function useConfirm(): [(options: ConfirmOptions) => Promise<boolean>, ReactNode] {
  const [request, setRequest] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setRequest({ ...options, resolve })),
    [],
  );
  const close = useCallback(
    (ok: boolean) => {
      request?.resolve(ok);
      setRequest(null);
    },
    [request],
  );

  useEffect(() => {
    if (!request) return;
    const previous = document.activeElement as HTMLElement | null;
    // Focus the safe choice (cancel) so Enter never confirms a destructive action by accident.
    const buttons = containerRef.current?.querySelectorAll<HTMLButtonElement>("[role=dialog] button");
    buttons?.[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [request, close]);

  const tone = TONE[request?.tone ?? "warning"];
  const dialog = (
    <div ref={containerRef}>
      <Modal
        isOpen={Boolean(request)}
        onClose={() => close(false)}
        title={request?.title ?? ""}
        description={request?.description}
        iconName={request?.icon ?? tone.icon}
        chipVariant={tone.chip}
        actions="double"
        primaryActionText={request?.confirmText ?? "Continuar"}
        primaryActionVariant={tone.button}
        onPrimaryAction={() => close(true)}
        secondaryActionText={request?.cancelText ?? "Cancelar"}
        onSecondaryAction={() => close(false)}
      />
    </div>
  );

  return [confirm, dialog];
}
