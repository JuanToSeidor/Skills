"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "caralstable";
import { CaralIcon } from "iconcaral2";

export interface Crumb {
  label: string;
  href?: string;
}

/** "← Cursos / Curso / Página": the first crumb carries the back arrow; the last one is the current page. */
export function EditorBreadcrumb({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Ruta de navegación">
      <ol className="flex min-w-0 items-center gap-2 text-neutral-800">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <li key={index} className={`flex min-w-0 items-center gap-2 ${isLast ? "" : "shrink-0"}`}>
              {index > 0 && <span aria-hidden>/</span>}
              {crumb.href && !isLast ? (
                <Link
                  href={crumb.href}
                  className="group flex min-w-0 items-center gap-2 rounded-md text-info-main hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main"
                >
                  {index === 0 && (
                    <span className="transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none">
                      <CaralIcon name="arrowLeft" size={20} color="var(--color-info-main)" />
                    </span>
                  )}
                  <span className="truncate">{crumb.label}</span>
                </Link>
              ) : (
                <span aria-current={isLast ? "page" : undefined} className="truncate">
                  {crumb.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

interface EditorShellProps {
  /** Settings column (left); it slides closed with the sidebar button. */
  sidebar: ReactNode;
  sidebarLabel: string;
  showSidebar: boolean;
  onToggleSidebar: () => void;
  /** Toolbar content after the sidebar button (e.g. tabs). */
  toolbar?: ReactNode;
  /** In-place preview: Preview toggles to "Editar". Left out when `previewHref` is given. */
  isPreview?: boolean;
  onTogglePreview?: () => void;
  /**
   * Preview in a new tab instead of in place. null: nothing to preview yet (the button is
   * disabled with `previewUnavailable` as its hint).
   */
  previewHref?: string | null;
  previewUnavailable?: string;
  onSave: () => void;
  isSaving: boolean;
  children: ReactNode;
}

/**
 * Two-column editor of the course admin: settings column + main panel with Preview/Guardar.
 * The settings column animates its grid track between 1fr and 0fr (1:3 ratio, as in the design).
 * It stays mounted so the form keeps its state; `inert` takes it out of focus and the a11y tree
 * when closed. The gap lives inside the column (pr-2.5), so it collapses with it.
 */
export function EditorShell({
  sidebar,
  sidebarLabel,
  showSidebar,
  onToggleSidebar,
  toolbar,
  isPreview = false,
  onTogglePreview,
  previewHref,
  previewUnavailable,
  onSave,
  isSaving,
  children,
}: EditorShellProps) {
  const toggleLabel = showSidebar ? `Ocultar ${sidebarLabel.toLowerCase()}` : `Mostrar ${sidebarLabel.toLowerCase()}`;
  return (
    <div
      className={`grid min-h-[calc(100vh-160px)] w-full grid-cols-1 gap-y-2.5 transition-[grid-template-columns] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none ${
        showSidebar ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]" : "lg:grid-cols-[minmax(0,0fr)_minmax(0,3fr)]"
      }`}
    >
      <div inert={!showSidebar} className={`min-w-0 overflow-hidden lg:pr-2.5 ${showSidebar ? "" : "max-lg:hidden"}`}>
        <aside
          aria-label={sidebarLabel}
          className={`h-full rounded-lg bg-container p-2.5 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none lg:min-w-[220px] ${
            showSidebar ? "translate-x-0 opacity-100" : "-translate-x-4 opacity-0"
          }`}
        >
          {sidebar}
        </aside>
      </div>

      <section className="flex min-w-0 flex-col gap-2.5 rounded-lg bg-container p-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="ghost"
            isIconButton
            iconName={showSidebar ? "closeSidebarRigt" : "closeSidebarLeft"}
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={onToggleSidebar}
            className="h-11 w-11 border border-neutral-800"
          />
          {toolbar}
          <div className="flex flex-1 items-center justify-end gap-2.5">
            {previewHref !== undefined ? (
              <Button
                variant="ghost"
                className="border border-neutral-800"
                disabled={!previewHref}
                title={previewHref ? "Abre una pestaña nueva con lo último que guardaste" : previewUnavailable}
                onClick={() => previewHref && window.open(previewHref, "_blank", "noopener")}
              >
                Preview
              </Button>
            ) : (
              <Button variant="ghost" className="border border-neutral-800" aria-pressed={isPreview} onClick={onTogglePreview}>
                {isPreview ? "Editar" : "Preview"}
              </Button>
            )}
            <Button variant="info" onClick={onSave} disabled={isSaving}>
              {isSaving ? "Guardando…" : "Guardar"}
            </Button>
          </div>
        </div>
        {children}
      </section>
    </div>
  );
}
