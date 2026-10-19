"use client";

import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
  getSortedRowModel,
  SortingState,
} from "@tanstack/react-table";
import { useState } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { EmptyState } from "./empty-state";
import { QueryError, TableSkeleton } from "./query-error";

interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  /**
   * The query's error, if it failed. Without this a failed request renders as
   * an empty table, which is how a 400 looked like "no results" for months.
   */
  error?: unknown;
  /** True while the first load is in flight; shows a skeleton, not "no data". */
  isLoading?: boolean;
  /** Re-runs the query from the error state. */
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function DataTable<T>({
  columns,
  data,
  onRowClick,
  emptyTitle = "No data found",
  emptyDescription,
  error,
  isLoading = false,
  onRetry,
  isRetrying = false,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="bg-surface-variant">
              {hg.headers.map((header) => (
                <th
                  key={header.id}
                  className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-4 h-11 border-b border-divider select-none"
                  style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}
                  onClick={header.column.getToggleSortingHandler()}
                >
                  <div className={cn("flex items-center gap-1", header.column.getCanSort() ? "cursor-pointer" : "")}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {header.column.getCanSort() && (
                      <span className="text-text-tertiary">
                        {header.column.getIsSorted() === "asc" ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : header.column.getIsSorted() === "desc" ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronsUpDown className="w-3.5 h-3.5" />
                        )}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                <EmptyState title={emptyTitle} description={emptyDescription} />
              </td>
            </tr>
          ) : (
            table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={cn(
                  "border-b border-divider h-[52px] transition-colors",
                  onRowClick ? "cursor-pointer hover:bg-surface-variant/50" : "hover:bg-surface-variant/30"
                )}
                onClick={() => onRowClick?.(row.original)}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 text-sm text-text-primary">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
