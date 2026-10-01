"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    flexRender,
    createColumnHelper,
    SortingState
} from "@tanstack/react-table";
import { useRef, useState, useMemo } from "react";
import { Product } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Edit, Eye, MoreHorizontal, Trash2, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";

// 1. Define High-Density Columns (B2B Optimized)
const columnHelper = createColumnHelper<Product>();

export function WorldClassProductGrid({
    data,
    onDelete,
    onEdit
}: {
    data: Product[];
    onDelete?: (id: number) => void;
    onEdit?: (id: number) => void;
}) {
    const [sorting, setSorting] = useState<SortingState>([]);

    const columns = useMemo(() => [
        columnHelper.accessor("name", {
            header: "Product Name",
            cell: (info) => (
                <div className="flex flex-col py-1">
                    <span className="font-semibold text-sm text-slate-900 truncate max-w-[200px]">
                        {info.getValue()}
                    </span>
                    <span className="text-xs text-slate-500 font-mono tracking-tight">
                        SKU: {info.row.original.id.toString().padStart(6, '0')}
                    </span>
                </div>
            ),
        }),
        columnHelper.accessor("category_name", {
            header: "Category",
            cell: (info) => (
                <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                    {info.getValue() || "Uncategorized"}
                </span>
            )
        }),
        columnHelper.accessor("stock_quantity", {
            header: "Stock",
            cell: (info) => {
                const stock = info.getValue() || 0;
                // Visual indicator for low stock (Quick Scan)
                return (
                    <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${stock < 10 ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`} />
                        <span className={`font-mono text-sm ${stock < 10 ? 'text-red-700 font-bold' : 'text-slate-700'}`}>
                            {stock}
                        </span>
                    </div>
                );
            }
        }),
        columnHelper.accessor("unit", {
            header: "Unit",
            cell: (info) => <span className="text-xs text-slate-500">{info.getValue()}</span>
        }),
        columnHelper.accessor("our_price", {
            header: "Price (Net)",
            cell: (info) => (
                <span className="font-mono text-sm tabular-nums text-slate-900 font-medium">
                    {formatGBP(info.getValue())}
                </span>
            )
        }),
        columnHelper.accessor(row => (row.stock_quantity || 0) > 0, {
            id: "is_available",
            header: "Status",
            cell: (info) => (
                <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-xs font-medium ${info.getValue() ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-slate-100 text-slate-600 border border-slate-200"
                    }`}>
                    {info.getValue() ? "Active" : "Out of Stock"}
                </span>
            )
        }),
        columnHelper.display({
            id: "actions",
            cell: (info) => (
                <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                        title="Edit"
                        onClick={() => onEdit?.(info.row.original.id)}
                        className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-primary-600 rounded-md transition-colors"
                    >
                        <Edit className="h-3.5 w-3.5" />
                    </button>
                    <button
                        title="Delete"
                        onClick={() => onDelete?.(info.row.original.id)}
                        className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-md transition-colors"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            )
        })
    ], [onDelete, onEdit]);

    // 2. React Table Instance
    const table = useReactTable({
        data,
        columns,
        state: {
            sorting,
        },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
    });

    // 3. Virtualization (The Performance Secret)
    const parentRef = useRef<HTMLDivElement>(null);
    const { rows } = table.getRowModel();

    const virtualizer = useVirtualizer({
        count: rows.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 49, // Compact row height (border included)
        overscan: 10,
    });

    const totalSize = virtualizer.getTotalSize();
    const virtualRows = virtualizer.getVirtualItems();
    const paddingTop = virtualRows.length > 0 ? virtualRows[0].start || 0 : 0;
    const paddingBottom = virtualRows.length > 0 ? totalSize - (virtualRows[virtualRows.length - 1].end || 0) : 0;

    return (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm flex flex-col h-[600px]">
            {/* Header with stats */}
            <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-sm text-slate-800 uppercase tracking-wider">
                        Inventory
                    </h3>
                    <span className="bg-slate-200 text-slate-600 text-xs font-bold px-1.5 py-0.5 rounded-full">
                        {data.length.toLocaleString()}
                    </span>
                </div>
                <div className="text-xs text-slate-400 italic">
                    {rows.length > 0 ? "Use Shift+Click to multi-sort" : "No items found"}
                </div>
            </div>

            {/* Virtualized Table Container */}
            <div
                ref={parentRef}
                className="flex-1 overflow-auto relative bg-white"
                style={{ contain: 'strict' }}
            >
                <div
                    style={{ height: `${totalSize}px` }}
                    className="w-full relative"
                >
                    <table className="w-full text-left border-collapse">
                        <thead className="sticky top-0 z-10 bg-slate-50 shadow-sm border-b border-slate-200 ring-1 ring-black ring-opacity-5">
                            {table.getHeaderGroups().map(headerGroup => (
                                <tr key={headerGroup.id}>
                                    {headerGroup.headers.map(header => (
                                        <th
                                            key={header.id}
                                            className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider select-none cursor-pointer hover:bg-slate-100 transition-colors bg-slate-50"
                                            style={{ width: header.getSize() }}
                                            onClick={header.column.getToggleSortingHandler()}
                                        >
                                            <div className="flex items-center gap-1">
                                                {flexRender(header.column.columnDef.header, header.getContext())}
                                                {{
                                                    asc: <ArrowUp className="w-3 h-3 text-primary-600" />,
                                                    desc: <ArrowDown className="w-3 h-3 text-primary-600" />,
                                                }[header.column.getIsSorted() as string] ?? null}
                                            </div>
                                        </th>
                                    ))}
                                    {/* Action Column Header */}
                                    {/* <th className="w-20 bg-slate-50"></th> */}
                                </tr>
                            ))}
                        </thead>

                        <tbody>
                            {paddingTop > 0 && (
                                <tr>
                                    <td style={{ height: `${paddingTop}px` }} />
                                </tr>
                            )}

                            {virtualRows.map((virtualRow) => {
                                const row = rows[virtualRow.index];
                                return (
                                    <tr
                                        key={row.id}
                                        className="group border-b border-slate-50 hover:bg-primary-50/50 transition-colors"
                                    >
                                        {row.getVisibleCells().map(cell => (
                                            <td
                                                key={cell.id}
                                                className="px-4 py-2 align-middle text-sm"
                                            >
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </td>
                                        ))}
                                    </tr>
                                );
                            })}

                            {paddingBottom > 0 && (
                                <tr>
                                    <td style={{ height: `${paddingBottom}px` }} />
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
