"use client";

import { CaralIcon } from "iconcaral2";

export type SortDirection = "asc" | "desc";
export interface SortState {
  key: string;
  direction: SortDirection;
}

export interface SortableColumn<T> {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
  width?: string;
  /** When set, the header toggles this sort key (server-side sorting). */
  sortKey?: string;
}

interface SortableTableProps<T> {
  data: T[];
  columns: SortableColumn<T>[];
  rowKey: (item: T) => string | number;
  sort: SortState;
  onSortChange: (sort: SortState) => void;
  /** Rendered after the last row, inside the table body (e.g. "loading more"). */
  footer?: React.ReactNode;
  className?: string;
}

/**
 * Same look as caralstable's Table, but the sort is controlled by the parent, so it can
 * be applied by the server to data loaded a page at a time. caralstable's Table only sorts
 * the rows it already has and does not report header clicks.
 */
export function SortableTable<T>({ data, columns, rowKey, sort, onSortChange, footer, className = "" }: SortableTableProps<T>) {
  const toggle = (sortKey: string) => {
    if (sort.key === sortKey) onSortChange({ key: sortKey, direction: sort.direction === "asc" ? "desc" : "asc" });
    else onSortChange({ key: sortKey, direction: "asc" });
  };

  return (
    <div className={`w-full overflow-hidden rounded-[6px] border border-neutral-800/10 shadow-md ${className}`}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-neutral-500">
              {columns.map((column) => {
                const active = column.sortKey !== undefined && sort.key === column.sortKey;
                return (
                  <th
                    key={column.key}
                    style={{ width: column.width }}
                    aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                    className="px-5 py-[15px] font-poppins text-[16px] font-semibold leading-[24px] text-neutral-900"
                  >
                    {column.sortKey ? (
                      <button
                        type="button"
                        onClick={() => toggle(column.sortKey!)}
                        className="-mx-2 -my-1 flex items-center gap-2 rounded px-2 py-1 hover:bg-neutral-800/5"
                      >
                        {column.header}
                        <CaralIcon
                          name={active && sort.direction === "asc" ? "chevronUp" : "chevronDown"}
                          size={14}
                          color={active ? "var(--color-seidor-main)" : "rgba(36, 37, 40, 0.2)"}
                        />
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="bg-container">
            {data.map((item) => (
              <tr key={rowKey(item)} className="border-b border-neutral-800/10 last:border-b-0">
                {columns.map((column) => (
                  <td key={column.key} className="px-5 py-[15px] font-poppins text-[14px] leading-[20px] text-neutral-900">
                    {column.render(item)}
                  </td>
                ))}
              </tr>
            ))}
            {footer && (
              <tr>
                <td colSpan={columns.length} className="px-5 py-4 text-center text-sm text-neutral-800">
                  {footer}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
