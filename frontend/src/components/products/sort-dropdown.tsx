'use client';

import { ArrowUpDown } from 'lucide-react';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/radix-select';

export type SortOption =
    | 'relevance'
    | 'price_asc'
    | 'price_desc'
    | 'newest'
    | 'best_selling'
    | 'rating';

interface SortDropdownProps {
    value: SortOption;
    onChange: (value: SortOption) => void;
}

const sortOptions = [
    { value: 'relevance' as const, label: 'Relevance' },
    { value: 'price_asc' as const, label: 'Price: Low to High' },
    { value: 'price_desc' as const, label: 'Price: High to Low' },
    { value: 'newest' as const, label: 'Newest First' },
    { value: 'best_selling' as const, label: 'Best Selling' },
    { value: 'rating' as const, label: 'Highest Rated' }
];

export function SortDropdown({ value, onChange }: SortDropdownProps) {
    return (
        <div className="flex items-center gap-2">
            <ArrowUpDown className="h-4 w-4 text-slate-400" />
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger className="w-[180px] h-9 text-sm border-slate-300 focus:ring-primary-500">
                    <SelectValue placeholder="Sort by..." />
                </SelectTrigger>
                <SelectContent>
                    {sortOptions.map(opt => (
                        <SelectItem key={opt.value} value={opt.value} className="text-sm">
                            {opt.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}
