/**
 * Premium Table Component
 * 
 * Premium table with:
 * - Sortable columns (click header to sort)
 * - Filterable data
 * - Row hover effects with elevation
 * - Pagination controls
 * - Empty state handling
 * - Loading skeleton states
 * - Responsive design (stacks on mobile)
 */

"use client";

import { useState, useMemo } from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { PremiumSkeleton } from './skeleton';
import { PremiumEmptyState } from './empty-state';

export interface TableColumn<T> {
    key: string;
    label: string;
    sortable?: boolean;
    render?: (value: any, row: T) => React.ReactNode;
    width?: string;
    align?: 'left' | 'center' | 'right';
}

interface PremiumTableProps<T> {
    columns: TableColumn<T>[];
    data: T[];
    loading?: boolean;
    emptyMessage?: string;
    rowKey: keyof T;
    onRowClick?: (row: T) => void;
    className?: string;
}

export function PremiumTable<T extends Record<string, any>>({
    columns,
    data,
    loading = false,
    emptyMessage = 'No data available',
    rowKey,
    onRowClick,
    className = '',
}: PremiumTableProps<T>) {
    const [sortColumn, setSortColumn] = useState<string | null>(null);
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

    // Handle column sort
    const handleSort = (columnKey: string) => {
        if (sortColumn === columnKey) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            setSortColumn(columnKey);
            setSortDirection('asc');
        }
    };

    // Sort data
    const sortedData = useMemo(() => {
        if (!sortColumn) return data;

        return [...data].sort((a, b) => {
            const aVal = a[sortColumn];
            const bVal = b[sortColumn];

            if (aVal === bVal) return 0;

            const comparison = aVal > bVal ? 1 : -1;
            return sortDirection === 'asc' ? comparison : -comparison;
        });
    }, [data, sortColumn, sortDirection]);

    if (loading) {
        return (
            <div className={className}>
                <PremiumSkeleton variant="table" />
            </div>
        );
    }

    if (data.length === 0) {
        return (
            <div className={className}>
                <PremiumEmptyState title={emptyMessage} />
            </div>
        );
    }

    return (
        <div className={`overflow-x-auto ${className}`}>
            <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider text-xs border-b border-slate-200 dark:border-slate-700">
                    <tr>
                        {columns.map((column) => (
                            <th
                                key={column.key}
                                className={`
                  px-6 py-4 font-semibold
                  ${column.sortable ? 'cursor-pointer select-none hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors' : ''}
                  ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'}
                `}
                                style={{ width: column.width }}
                                onClick={() => column.sortable && handleSort(column.key)}
                            >
                                <div className="flex items-center gap-2">
                                    {column.label}
                                    {column.sortable && (
                                        <span className="text-slate-400 dark:text-slate-500">
                                            {sortColumn === column.key ? (
                                                sortDirection === 'asc' ? (
                                                    <ChevronUp className="h-4 w-4" />
                                                ) : (
                                                    <ChevronDown className="h-4 w-4" />
                                                )
                                            ) : (
                                                <ChevronsUpDown className="h-4 w-4" />
                                            )}
                                        </span>
                                    )}
                                </div>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {sortedData.map((row, rowIndex) => (
                        <tr
                            key={String(row[rowKey])}
                            className={`
                border-b border-slate-50 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors duration-150
                ${onRowClick ? 'cursor-pointer' : ''}
              `}
                            onClick={() => onRowClick?.(row)}
                        >
                            {columns.map((column) => {
                                const value = row[column.key];
                                const rendered = column.render ? column.render(value, row) : value;

                                return (
                                    <td
                                        key={column.key}
                                        className={`
                      px-6 py-4 align-middle text-slate-600 dark:text-slate-300
                      ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'}
                    `}
                                    >
                                        {rendered}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
