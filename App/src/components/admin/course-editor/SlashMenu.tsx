"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { CaralIcon } from "iconcaral2";
import type { SlashCommandItem } from "./slashCommands";

export interface SlashMenuProps {
  items: SlashCommandItem[];
  command: (item: SlashCommandItem) => void;
}

export interface SlashMenuHandle {
  onKeyDown: (event: KeyboardEvent) => boolean;
}

/** Floating list shown while typing "/" in the editor. Arrows + Enter, or click. */
export const SlashMenu = forwardRef<SlashMenuHandle, SlashMenuProps>(function SlashMenu({ items, command }, ref) {
  const [selected, setSelected] = useState(0);
  const [prevItems, setPrevItems] = useState(items);
  const listRef = useRef<HTMLDivElement>(null);

  // New filter results: go back to the first item (state adjusted during render, not in an effect).
  if (items !== prevItems) {
    setPrevItems(items);
    setSelected(0);
  }

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${selected}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  useImperativeHandle(ref, () => ({
    onKeyDown: (event) => {
      if (items.length === 0) return false;
      if (event.key === "ArrowDown") {
        setSelected((i) => (i + 1) % items.length);
        return true;
      }
      if (event.key === "ArrowUp") {
        setSelected((i) => (i - 1 + items.length) % items.length);
        return true;
      }
      if (event.key === "Enter") {
        command(items[selected]);
        return true;
      }
      return false;
    },
  }));

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label="Insertar bloque"
      className="max-h-80 w-72 overflow-y-auto rounded-lg border border-neutral-500 bg-container p-1 shadow-lg"
    >
      {items.length === 0 ? (
        <p className="px-3 py-2 text-sm text-neutral-800">Sin resultados</p>
      ) : (
        items.map((item, index) => {
          const active = index === selected;
          return (
            <button
              key={item.title}
              type="button"
              role="option"
              aria-selected={active}
              data-index={index}
              onMouseEnter={() => setSelected(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => command(item)}
              className={`flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left ${active ? "bg-info-100" : ""}`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-neutral-500 bg-neutral-400">
                <CaralIcon name={item.icon} size={18} color="var(--color-neutral-900)" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-sm text-neutral-900">
                  <span className="text-info-main">/</span> {item.title}
                </span>
                <span className="truncate text-xs text-neutral-800">{item.description}</span>
              </span>
            </button>
          );
        })
      )}
    </div>
  );
});
