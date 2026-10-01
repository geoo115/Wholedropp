"use client";

import { LayoutGrid, List, Grid3X3 } from "lucide-react";

export type ViewMode = "grid" | "list" | "compact";

interface ViewModeSelectorProps {
    mode: ViewMode;
    onChange: (mode: ViewMode) => void;
}

export function ViewModeSelector({ mode, onChange }: ViewModeSelectorProps) {
    const modes: { id: ViewMode; icon: typeof LayoutGrid; label: string }[] = [
        { id: "grid", icon: LayoutGrid, label: "Grid" },
        { id: "list", icon: List, label: "List" },
        { id: "compact", icon: Grid3X3, label: "Compact" },
    ];

    return (
        <div className="flex bg-slate-100 rounded-lg p-1">
            {modes.map(({ id, icon: Icon, label }) => (
                <button
                    key={id}
                    onClick={() => onChange(id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${mode === id
                            ? "bg-white text-primary-600 shadow-sm"
                            : "text-slate-500 hover:text-slate-700"
                        }`}
                    title={label}
                >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{label}</span>
                </button>
            ))}
        </div>
    );
}
