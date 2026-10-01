import React from 'react';
import { X, Download, Trash2, CheckCircle, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button'; // Assuming this exists or using standard buttons
import { cn } from '@/lib/utils';

interface Action {
    label: string;
    icon?: React.ElementType;
    onClick: () => void;
    variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
}

interface BulkActionBarProps {
    selectedCount: number;
    onClearSelection: () => void;
    actions?: Action[];
    className?: string; // Add className prop for better flexibility
}

export function BulkActionBar({
    selectedCount,
    onClearSelection,
    actions = [],
    className
}: BulkActionBarProps) {
    if (selectedCount === 0) return null;

    return (
        <div className={cn(
            "fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300",
            className
        )}>
            <div className="bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-4 border border-slate-700/50 min-w-[300px] sm:min-w-[400px] backdrop-blur-md bg-opacity-95">
                <div className="flex items-center gap-3 pr-4 border-r border-slate-700">
                    <div className="bg-emerald-500 text-slate-900 font-bold w-6 h-6 rounded-full flex items-center justify-center text-xs">
                        {selectedCount}
                    </div>
                    <span className="text-sm font-medium whitespace-nowrap">Selected</span>
                </div>

                <div className="flex items-center gap-2 flex-1 justify-end">
                    {actions.map((action, idx) => (
                        <button
                            key={idx}
                            onClick={action.onClick}
                            className={cn(
                                "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                                action.variant === 'destructive'
                                    ? "bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300"
                                    : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                            )}
                        >
                            {action.icon && <action.icon className="h-3.5 w-3.5" />}
                            {action.label}
                        </button>
                    ))}
                </div>

                <button
                    onClick={onClearSelection}
                    className="ml-2 text-slate-500 hover:text-white transition-colors"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
