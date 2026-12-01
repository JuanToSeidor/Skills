"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Drawer } from "caralstable";
import { RoleGuard } from "@/components/RoleGuard";
import { SortableTable, type SortableColumn } from "@/components/admin/SortableTable";
import { useAuth } from "@/context/AuthContext";
import {
  strapiApi,
  type AdminCertificado,
  type AdminCertificadoFilters,
  type AdminCertificadosQuery,
  type AdminFilterOption,
} from "@/lib/api";
import { ROLES, hasRole } from "@/lib/roles";

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 300;

type Sort = AdminCertificadosQuery["sort"];
const DEFAULT_SORT: Sort = { key: "fecha", direction: "desc" };

const dateFormat = new Intl.DateTimeFormat("es", { day: "2-digit", month: "short", year: "numeric" });

const columns: SortableColumn<AdminCertificado>[] = [
  {
    key: "codigo",
    header: "Código",
    width: "130px",
    sortKey: "codigo",
    render: (c) => (
      <span className="font-mono text-sm text-neutral-900" title={c.codigo}>
        {c.codigo.slice(0, 8)}
      </span>
    ),
  },
  {
    key: "alumno",
    header: "Alumno",
    sortKey: "alumno",
    render: (c) =>
      c.alumno ? (
        <div className="flex flex-col">
          <span className="font-medium text-neutral-900">{c.alumno.nombre || "Sin nombre"}</span>
          <span className="text-sm text-neutral-800">{c.alumno.email}</span>
        </div>
      ) : (
        <span className="text-neutral-800">Usuario eliminado</span>
      ),
  },
  {
    key: "curso",
    header: "Curso",
    sortKey: "curso",
    render: (c) => <span className="text-neutral-900">{c.curso?.titulo || "Curso eliminado"}</span>,
  },
  {
    key: "workspace",
    header: "Workspace",
    width: "200px",
    sortKey: "workspace",
    render: (c) => <span className="text-neutral-800">{c.alumno?.workspace || "-"}</span>,
  },
  {
    key: "fecha",
    header: "Emitido",
    width: "140px",
    sortKey: "fecha",
    render: (c) => <span className="text-neutral-800">{dateFormat.format(new Date(c.fecha))}</span>,
  },
];

function toggle(set: Set<string>, value: string) {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

function CheckboxGroup({
  title,
  options,
  selected,
  onChange,
}: {
  title: string;
  options: AdminFilterOption[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <legend className="font-semibold text-neutral-900">{title}</legend>
        {selected.size > 0 && (
          <button type="button" onClick={() => onChange(new Set())} className="text-sm text-info-main hover:underline">
            Quitar selección
          </button>
        )}
      </div>
      {options.length === 0 ? (
        <p className="text-sm text-neutral-800">Sin opciones.</p>
      ) : (
        <div className="flex flex-col gap-1">
          {options.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-neutral-900 hover:bg-neutral-500"
            >
              <input
                type="checkbox"
                checked={selected.has(option.value)}
                onChange={() => onChange(toggle(selected, option.value))}
                className="h-4 w-4 accent-[var(--color-info-main)]"
              />
              <span className="flex-1">{option.label}</span>
              <span className="text-sm text-neutral-800">{option.count}</span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}

export default function AdminCertificadosPage() {
  const { token, user } = useAuth();
  // A course admin sees every workspace; a workspace admin only theirs (the backend scopes the list).
  const allWorkspaces = hasRole(user, [ROLES.courseAdmin]);
  const visibleColumns = allWorkspaces ? columns : columns.filter((c) => c.key !== "workspace");

  const [rows, setRows] = useState<AdminCertificado[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<AdminCertificadoFilters | null>(null);
  const [cursos, setCursos] = useState<Set<string>>(new Set());
  const [workspaces, setWorkspaces] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<Sort>(DEFAULT_SORT);
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // The query of the list on screen; "load more" pages must use the same one.
  const queryRef = useRef<Omit<AdminCertificadosQuery, "start" | "limit" | "signal"> | null>(null);
  const loadingMoreRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Search runs a moment after the user stops typing.
  useEffect(() => {
    const timer = setTimeout(() => setQ(searchInput.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!token) return;
    strapiApi
      .getAdminCertificadoFilters(token)
      .then(setFilters)
      .catch(() => setFilters({ total: 0, cursos: [], workspaces: [] }));
  }, [token]);

  // First page, again whenever the sort, filters or search change.
  useEffect(() => {
    if (!token) return;
    const query = { sort, cursos: [...cursos], workspaces: [...workspaces], q };
    queryRef.current = query;
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    strapiApi
      .getAdminCertificados(token, { ...query, start: 0, limit: PAGE_SIZE, signal: controller.signal })
      .then((page) => {
        setRows(page.data);
        setTotal(page.total);
        setHasMore(page.hasMore);
        setIsLoading(false);
      })
      .catch((err: Error) => {
        if (controller.signal.aborted) return;
        setError(err.message);
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [token, sort, cursos, workspaces, q]);

  const loadMore = useCallback(async () => {
    const query = queryRef.current;
    if (!token || !query || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    try {
      const page = await strapiApi.getAdminCertificados(token, { ...query, start: rows.length, limit: PAGE_SIZE });
      // Ignore the page if the filters changed while it was loading.
      if (queryRef.current !== query) return;
      setRows((prev) => {
        const seen = new Set(prev.map((r) => r.id));
        return [...prev, ...page.data.filter((r) => !seen.has(r.id))];
      });
      setTotal(page.total);
      setHasMore(page.hasMore);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [token, rows.length]);

  // Infinite scroll: load the next page when the end of the list comes into view.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoading) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore();
      },
      { rootMargin: "300px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isLoading, loadMore]);

  const activeFilters = cursos.size + workspaces.size;
  const isFiltered = activeFilters > 0 || !!q;
  const grandTotal = filters?.total ?? total;

  const clearFilters = () => {
    setCursos(new Set());
    setWorkspaces(new Set());
  };

  const closeSearch = () => {
    setSearchInput("");
    setIsSearchOpen(false);
  };

  return (
    <RoleGuard allow={[ROLES.courseAdmin, ROLES.workspaceAdmin]}>
      <div className="flex flex-col gap-6 w-full">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-neutral-800 text-sm font-medium">Administrador</p>
            <h1 className="text-2xl font-semibold text-neutral-900">Certificados</h1>
            <p className="text-neutral-800">
              {allWorkspaces
                ? "Certificados emitidos al completar un curso, de todos los workspaces."
                : `Certificados emitidos a los usuarios de ${user?.workspace?.nombre || "tu workspace"} al completar un curso.`}{" "}
              Haz clic en una columna para ordenar.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isSearchOpen && (
              <input
                type="search"
                autoFocus
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") closeSearch();
                }}
                placeholder="Alumno, email o código"
                aria-label="Buscar certificados"
                className="h-10 w-64 rounded-md border border-neutral-800 bg-neutral-400 px-3 text-neutral-900 placeholder:text-neutral-800 focus:outline-none focus:ring-2 focus:ring-info-main/40"
              />
            )}
            <Button
              variant="ghost"
              hasBorder
              isIconButton
              iconName={isSearchOpen ? "x" : "search"}
              title={isSearchOpen ? "Cerrar búsqueda" : "Buscar"}
              aria-label={isSearchOpen ? "Cerrar búsqueda" : "Buscar"}
              onClick={() => (isSearchOpen ? closeSearch() : setIsSearchOpen(true))}
            />
            <div className="relative">
              <Button
                variant="info"
                isIconButton
                iconName="filter"
                title="Filtros"
                aria-label={activeFilters ? `Filtros (${activeFilters} activos)` : "Filtros"}
                onClick={() => setIsFilterOpen(true)}
              />
              {activeFilters > 0 && (
                <span className="pointer-events-none absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger-main px-1 text-xs font-semibold text-neutral-100">
                  {activeFilters}
                </span>
              )}
            </div>
          </div>
        </div>

        {error && rows.length === 0 ? (
          <p className="text-red-600">{error}</p>
        ) : isLoading && rows.length === 0 ? (
          <p className="text-neutral-800">Cargando certificados…</p>
        ) : !isFiltered && total === 0 ? (
          <p className="text-neutral-800">Todavía no se ha emitido ningún certificado.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-800">
              <span>
                {isFiltered
                  ? `${total} de ${grandTotal} certificados`
                  : `${total} ${total === 1 ? "certificado emitido" : "certificados emitidos"}`}
                {rows.length < total && ` · mostrando ${rows.length}`}
              </span>
              {activeFilters > 0 && (
                <button type="button" onClick={clearFilters} className="text-info-main hover:underline">
                  Limpiar filtros
                </button>
              )}
            </div>

            {total === 0 && !isLoading ? (
              <p className="text-neutral-800">Ningún certificado coincide con la búsqueda o los filtros.</p>
            ) : (
              <div className={isLoading ? "opacity-60 transition-opacity" : "transition-opacity"}>
                <SortableTable
                  data={rows}
                  columns={visibleColumns}
                  rowKey={(c) => c.id}
                  sort={sort}
                  onSortChange={(next) => setSort(next as Sort)}
                  footer={
                    isLoadingMore
                      ? "Cargando más certificados…"
                      : error
                        ? error
                        : !hasMore && rows.length > PAGE_SIZE
                          ? "No hay más certificados."
                          : null
                  }
                />
                <div ref={sentinelRef} aria-hidden className="h-px" />
              </div>
            )}
          </>
        )}
      </div>

      <Drawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        title="Filtros"
        size="md"
        className="!w-full sm:!w-[400px] !min-w-0"
      >
        <div className="flex h-full flex-col">
          <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
            {filters === null ? (
              <p className="text-sm text-neutral-800">Cargando filtros…</p>
            ) : (
              <>
                <CheckboxGroup title="Cursos" options={filters.cursos} selected={cursos} onChange={setCursos} />
                {allWorkspaces && (
                  <CheckboxGroup title="Workspaces" options={filters.workspaces} selected={workspaces} onChange={setWorkspaces} />
                )}
              </>
            )}
          </div>
          <div className="flex justify-end gap-3 border-t border-neutral-800/20 p-5">
            <Button variant="ghost" hasBorder onClick={clearFilters} disabled={activeFilters === 0}>
              Limpiar
            </Button>
            <Button variant="info" onClick={() => setIsFilterOpen(false)} disabled={isLoading}>
              {isLoading ? "Buscando…" : `Ver ${total} ${total === 1 ? "certificado" : "certificados"}`}
            </Button>
          </div>
        </div>
      </Drawer>
    </RoleGuard>
  );
}
