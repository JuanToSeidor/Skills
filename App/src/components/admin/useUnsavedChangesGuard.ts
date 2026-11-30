"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { ConfirmOptions } from "./ConfirmDialog";

const LEAVE_DIALOG: ConfirmOptions = {
  title: "Tienes cambios sin guardar",
  description: "Si sales ahora, los cambios que hiciste se pierden.",
  confirmText: "Salir sin guardar",
  cancelText: "Seguir editando",
  tone: "warning",
};

/**
 * While `isDirty`, leaving through any in-app link (menu, breadcrumb, lesson manager…)
 * asks first with the caral modal. Closing or reloading the tab can only show the
 * browser's own dialog: browsers do not allow a custom one there.
 */
export function useUnsavedChangesGuard(isDirty: boolean, confirm: (options: ConfirmOptions) => Promise<boolean>) {
  const router = useRouter();
  const dirtyRef = useRef(isDirty);
  useEffect(() => {
    dirtyRef.current = isDirty;
  }, [isDirty]);

  useEffect(() => {
    // Capture phase on the document runs before React (and next/link) see the click.
    const onClick = (event: MouseEvent) => {
      if (!dirtyRef.current || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // new tab/window: nothing is lost
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return; // same page (e.g. #hash)

      event.preventDefault();
      event.stopPropagation();
      void confirm(LEAVE_DIALOG).then((leave) => {
        if (!leave) return;
        dirtyRef.current = false;
        router.push(url.pathname + url.search + url.hash);
      });
    };

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [confirm, router]);
}
