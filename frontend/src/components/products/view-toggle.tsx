"use client";

import { LayoutGrid, List, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ViewMode = "grid" | "list" | "compact" | "table";

interface ViewToggleProps {
    mode: ViewMode;
    onChange: (mode: ViewMode) => void;
    className?: string;
    showCompact?: boolean;
}

/**
 * View Toggle Component
 * 
 * Allows users to switch between grid, list, and compact views.
 * Similar to Amazon/Alibaba product listing toggles.
 */
export function ViewToggle({
    mode,
    onChange,
    className,
    showCompact = false,
}: ViewToggleProps) {
    const views: { id: ViewMode; icon: typeof LayoutGrid; label: string }[] = [
        { id: "grid", icon: LayoutGrid, label: "Grid View" },
        { id: "list", icon: List, label: "List View" },
        { id: "table", icon: Table2, label: "Table View" },
        ...(showCompact ? [{ id: "compact" as ViewMode, icon: Table2, label: "Compact View" }] : []),
    ];

    return (
        <div className={cn("flex items-center gap-1 p-1 bg-slate-100 rounded-lg", className)}>
            {views.map(({ id, icon: Icon, label }) => (
                <button
                    key={id}
                    onClick={() => onChange(id)}
                    title={label}
                    className={cn(
                        "p-2 rounded-md transition-all duration-200",
                        mode === id
                            ? "bg-white text-primary-600 shadow-sm"
                            : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
                    )}
                >
                    <Icon className="h-4 w-4" />
                </button>
            ))}
        </div>
    );
}

/**
 * Save and load view preference from localStorage
 */
const VIEW_MODE_KEY = "product_view_mode";

export function saveViewMode(mode: ViewMode) {
    if (typeof window === "undefined") return;
    localStorage.setItem(VIEW_MODE_KEY, mode);
}

export function getViewMode(): ViewMode {
    if (typeof window === "undefined") return "grid";
    const saved = localStorage.getItem(VIEW_MODE_KEY);
    if (saved === "grid" || saved === "list" || saved === "table" || saved === "compact") {
        return saved;
    }
    return "grid";
}
