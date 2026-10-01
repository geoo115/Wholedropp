'use client';

import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatGBP } from '@/lib/utils';

interface ActiveFilter {
    key: string;
    label: string;
    value: string;
}

interface ActiveFiltersProps {
    filters: ActiveFilter[];
    onRemove: (key: string) => void;
    onClearAll: () => void;
}

export function ActiveFilters({ filters, onRemove, onClearAll }: ActiveFiltersProps) {
    if (filters.length === 0) return null;

    return (
        <div className="flex flex-wrap items-center gap-3 p-4 bg-white rounded-xl border border-slate-200 mb-6 shadow-sm">
            <span className="text-sm font-semibold text-slate-700">Active Filters:</span>
            <div className="flex flex-wrap gap-2">
                {filters.map((filter) => (
                    <Badge
                        key={filter.key}
                        variant="secondary"
                        className="gap-2 pl-3 pr-2 py-1.5 bg-primary-50 border-primary-200 text-primary-700 hover:bg-primary-100 transition-all animate-in fade-in zoom-in duration-300"
                    >
                        <span className="font-medium">{filter.label}: {filter.value}</span>
                        <button
                            onClick={() => onRemove(filter.key)}
                            className="hover:text-primary-900 transition-colors hover:rotate-90 transform duration-200"
                            aria-label={`Remove ${filter.label} filter`}
                        >
                            <X className="h-3 w-3" />
                        </button>
                    </Badge>
                ))}
            </div>
            <Button
                variant="ghost"
                size="sm"
                onClick={onClearAll}
                className="ml-auto text-slate-600 hover:text-slate-900"
            >
                Clear All
            </Button>
        </div>
    );
}
