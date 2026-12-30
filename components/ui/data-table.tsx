"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronSortIcon } from "@/components/icons";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  sortValue?: (row: T) => string | number;
  headerClassName?: string;
  cellClassName?: string;
  render: (row: T) => ReactNode;
}

export function DataTable<T>({
  data,
  columns,
  getRowKey,
  emptyTitle = "No records found",
  emptyDescription = "Adjust your search or filters.",
  defaultSortKey,
  defaultSortDir = "asc",
}: {
  data: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  defaultSortKey?: string;
  defaultSortDir?: "asc" | "desc";
}) {
  const [sortKey, setSortKey] = useState<string | null>(defaultSortKey ?? null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">(defaultSortDir);

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return data;
    const accessor = col.sortValue;
    return [...data].sort((a, b) => {
      const av = accessor(a);
      const bv = accessor(b);
      let cmp = 0;
      if (typeof av === "number" && typeof bv === "number") {
        cmp = av - bv;
      } else {
        cmp = String(av).localeCompare(String(bv), undefined, {
          numeric: true,
          sensitivity: "base",
        });
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [columns, data, sortDir, sortKey]);

  function handleSort(key: string) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-md border border-[#E6E4DF] bg-white">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-full border-collapse text-left text-[14.5px] tabular-nums">
          <thead>
            <tr className="border-b border-[#E6E4DF] bg-[#F8F7F4]">
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                const alignRight = col.align === "right";
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={`whitespace-nowrap px-4 py-3 text-[12.5px] font-semibold uppercase tracking-wider text-[#6B6A65] ${
                      alignRight ? "text-right" : "text-left"
                    } ${col.headerClassName ?? ""}`}
                  >
                    {col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className={`inline-flex items-center gap-1.5 uppercase tracking-wider transition-colors hover:text-[#18181B] focus:outline-none ${
                          alignRight ? "flex-row-reverse" : ""
                        }`}
                      >
                        <span>{col.header}</span>
                        <ChevronSortIcon
                          direction={isSorted ? sortDir : null}
                          className={`h-3.5 w-3.5 ${
                            isSorted ? "text-[#0F766E]" : "text-[#6B6A65]"
                          }`}
                        />
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6E4DF]">
            {sortedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center">
                  <p className="text-[15.5px] font-semibold text-[#18181B]">{emptyTitle}</p>
                  <p className="mt-1 text-[14px] text-[#6B6A65]">{emptyDescription}</p>
                </td>
              </tr>
            ) : (
              sortedData.map((row) => (
                <tr
                  key={getRowKey(row)}
                  className="transition-colors hover:bg-[#FAF9F6]"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-4 align-middle text-[14.5px] text-[#18181B] ${
                        col.align === "right" ? "text-right" : "text-left"
                      } ${col.cellClassName ?? ""}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
