"use client";

import type { ReactNode } from "react";
import { CaralIcon, type Icons } from "iconcaral2";

/**
 * "3D" answer card of the design; `active` is the highlighted (correct) look.
 * `compact` trims the side padding and aligns to the top, for long texts that wrap.
 */
export function OptionCard({
  active,
  compact,
  children,
  className = "",
}: {
  active?: boolean;
  compact?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`group/option relative flex gap-1 rounded-[14px] border-2 transition-[background-color,border-color,box-shadow] duration-200 motion-reduce:transition-none ${
        compact ? "items-start px-3 py-3 sm:py-4" : "items-center px-4 py-3 sm:px-[29px] sm:py-5"
      } ${
        active
          ? "border-info-main bg-info-100 shadow-[0px_8px_0px_2px_var(--color-info-main)]"
          : "border-neutral-800 bg-container shadow-[0px_8px_0px_2px_var(--color-neutral-800)]"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/** Text input that looks like plain text until focused (inline editing). */
export const INLINE_INPUT =
  "min-w-0 flex-1 rounded bg-transparent px-1 outline-none placeholder:text-neutral-800 focus-visible:ring-2 focus-visible:ring-info-main/40 disabled:cursor-default";

/** Tim Skills with his speech bubble, as students see a question. `children` is the bubble text (an input when editing). */
export function TimBubble({ children, label = "Tim Skills" }: { children: ReactNode; label?: string }) {
  return (
    <div className="flex w-full items-center gap-2.5">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-full bg-info-light md:size-[166px]" aria-hidden>
        {/* Same crop of the full-body illustration as the design. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/img/tim-skills-figura.png"
          alt=""
          className="absolute left-[-152.28%] top-[-12.43%] h-[255.47%] w-[384.19%] max-w-none"
        />
      </div>
      <div className="flex min-w-0 flex-1 items-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/burbuja-triangulo.svg" alt="" width={33} height={33} className="size-[33px] shrink-0" aria-hidden />
        <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-b-[10px] rounded-tr-[10px] bg-neutral-400 px-5 py-2.5">
          <p className="text-lg font-medium leading-6 text-neutral-800 md:text-[23px]">{label}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Small icon-only action (move, delete…). */
export function IconAction({
  icon,
  label,
  onClick,
  disabled,
  danger,
}: {
  icon: Icons;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="flex size-8 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main hover:bg-neutral-500 disabled:cursor-not-allowed disabled:opacity-30"
    >
      <CaralIcon name={icon} size={18} color={danger ? "var(--color-danger-main)" : "var(--color-neutral-900)"} />
    </button>
  );
}

/** Dashed "add" button used inside the games. */
export function AddButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex items-center justify-center gap-2 rounded-[14px] border-2 border-dashed border-neutral-800 px-4 py-3 text-neutral-800 transition-colors hover:border-info-main hover:text-info-main focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main disabled:cursor-not-allowed disabled:opacity-40"
    >
      <CaralIcon name="plus" size={18} color="currentColor" />
      {children}
    </button>
  );
}
