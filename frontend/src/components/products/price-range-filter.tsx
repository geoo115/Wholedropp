'use client';

import { useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { formatGBP } from '@/lib/utils';

interface PriceRangeFilterProps {
    onApply: (min: number, max: number) => void;
    initialMin?: number;
    initialMax?: number;
    min?: number;
    max?: number;
}

export function PriceRangeFilter({
    onApply,
    initialMin = 0,
    initialMax = 1000,
    min = 0,
    max = 1000
}: PriceRangeFilterProps) {
    const [range, setRange] = useState([initialMin, initialMax]);

    const handleApply = () => {
        onApply(range[0], range[1]);
    };

    return (
        <div className="space-y-4">
            <h3 className="font-semibold text-sm text-slate-900">Price Range</h3>

            <div className="flex gap-2 items-center">
                <Input
                    type="number"
                    value={range[0]}
                    onChange={(e) => setRange([Math.max(min, +e.target.value), range[1]])}
                    className="w-24 h-9 text-sm"
                    min={min}
                    max={range[1]}
                />
                <span className="text-slate-400 text-sm">—</span>
                <Input
                    type="number"
                    value={range[1]}
                    onChange={(e) => setRange([range[0], Math.min(max, +e.target.value)])}
                    className="w-24 h-9 text-sm"
                    min={range[0]}
                    max={max}
                />
            </div>

            <div className="px-2">
                <Slider
                    value={range}
                    onValueChange={setRange}
                    min={min}
                    max={max}
                    step={10}
                    className="w-full"
                />
            </div>

            <div className="flex justify-between text-xs text-slate-500">
                <span>{formatGBP(min)}</span>
                <span>{formatGBP(max)}</span>
            </div>

            <Button
                onClick={handleApply}
                className="w-full"
                size="sm"
            >
                Apply Filter
            </Button>
        </div>
    );
}
