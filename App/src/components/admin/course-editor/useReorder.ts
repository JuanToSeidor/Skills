"use client";

import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";

/**
 * Drag-and-drop + keyboard reordering of one list of ids (modules, or the submodules of a module).
 * Drag: spread `itemProps(id)` on each item. Keyboard: put `handleProps(id, label)` on its grip button
 * (ArrowUp/ArrowDown move it). `announcement` is for an aria-live region.
 */
export function useReorder(order: string[], onChange: (order: string[]) => void, disabled?: boolean) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const handles = useRef(new Map<string, HTMLButtonElement>());

  const move = (id: string, toIndex: number) => {
    const from = order.indexOf(id);
    if (from < 0 || toIndex < 0 || toIndex >= order.length || from === toIndex) return false;
    const next = [...order];
    next.splice(from, 1);
    next.splice(toIndex, 0, id);
    onChange(next);
    return true;
  };

  const itemProps = (id: string) => ({
    draggable: !disabled,
    onDragStart: (event: DragEvent<HTMLElement>) => {
      // A nested list (submodules inside a module) must not start the outer drag too.
      event.stopPropagation();
      event.dataTransfer.effectAllowed = "move";
      // Firefox only starts a drag when some data is set.
      event.dataTransfer.setData("text/plain", id);
      setDraggingId(id);
    },
    onDragOver: (event: DragEvent<HTMLElement>) => {
      if (!draggingId || !order.includes(draggingId)) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = "move";
      if (id === draggingId) return;
      const from = order.indexOf(draggingId);
      const to = order.indexOf(id);
      // Swap only past the target's middle, so a taller item doesn't swap back and forth.
      const rect = event.currentTarget.getBoundingClientRect();
      const middle = rect.top + rect.height / 2;
      if ((from < to && event.clientY > middle) || (from > to && event.clientY < middle)) move(draggingId, to);
    },
    onDrop: (event: DragEvent<HTMLElement>) => event.preventDefault(),
    onDragEnd: (event: DragEvent<HTMLElement>) => {
      event.stopPropagation();
      setDraggingId(null);
    },
  });

  const handleProps = (id: string, label: string) => ({
    ref: (el: HTMLButtonElement | null) => {
      if (el) handles.current.set(id, el);
      else handles.current.delete(id);
    },
    disabled,
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      const index = order.indexOf(id);
      const target = event.key === "ArrowUp" ? index - 1 : event.key === "ArrowDown" ? index + 1 : null;
      if (target === null) return;
      event.preventDefault();
      event.stopPropagation();
      if (move(id, target)) {
        setAnnouncement(`${label} movido a la posición ${target + 1} de ${order.length}.`);
        // The list re-renders in the new order; keep focus on the handle that was moved.
        requestAnimationFrame(() => handles.current.get(id)?.focus());
      }
    },
    "aria-label": `Mover ${label}, posición ${order.indexOf(id) + 1} de ${order.length}`,
    title: "Arrastra para cambiar el orden",
  });

  return { draggingId, announcement, itemProps, handleProps };
}
