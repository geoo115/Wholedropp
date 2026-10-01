"use client";

import { X } from "lucide-react";

export interface ActiveFilter {
    type: "category" | "vendor" | "price" | "stock" | "tag";
    label: string;
    value: string;
}

interface ActiveFilterPillsProps {
    filters: ActiveFilter[];
    onRemove: (filter: ActiveFilter) => void;
    onClearAll: () => void;
}

export function ActiveFilterPills({ filters, onRemove, onClearAll }: ActiveFilterPillsProps) {
    if (filters.length === 0) return null;

    const getFilterColor = (type: ActiveFilter["type"]) => {
        switch (type) {
            case "category": return "bg-primary-100 text-primary-700 border-primary-200";
            case "vendor": return "bg-blue-100 text-blue-700 border-blue-200";
            case "price": return "bg-emerald-100 text-emerald-700 border-emerald-200";
            case "stock": return "bg-amber-100 text-amber-700 border-amber-200";
            case "tag": return "bg-purple-100 text-purple-700 border-purple-200";
            default: return "bg-slate-100 text-slate-700 border-slate-200";
        }
    };

    return (
        <div className="flex flex-wrap items-center gap-2 py-3 px-4 bg-white/80 backdrop-blur-sm rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide mr-2">Active:</span>

            {filters.map((filter, index) => (
                <button
                    key={`${filter.type}-${filter.value}-${index}`}
                    onClick={() => onRemove(filter)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-all hover:scale-105 hover:shadow-md group ${getFilterColor(filter.type)}`}
                >
                    <span className="capitalize">{filter.type}:</span>
                    <span className="font-bold">{filter.label}</span>
                    <X className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
                </button>
            ))}

            {filters.length > 1 && (
                <button
                    onClick={onClearAll}
                    className="ml-2 text-sm font-semibold text-red-600 hover:text-red-700 hover:underline transition-colors"
                >
                    Clear All
                </button>
            )}
        </div>
    );
}
