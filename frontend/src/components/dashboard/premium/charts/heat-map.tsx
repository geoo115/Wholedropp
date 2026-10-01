/**
 * HeatMap Chart Component
 * 
 * Calendar activity visualization (like GitHub contributions)
 * Shows activity intensity over time
 */

"use client";

import { useState } from "react";

interface HeatMapDataPoint {
    date: string;
    count: number;
}

interface HeatMapProps {
    data: HeatMapDataPoint[];
    colorScale?: string[];
    cellSize?: number;
    gap?: number;
}

export function HeatMap({
    data,
    colorScale = ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"],
    cellSize = 12,
    gap = 3,
}: HeatMapProps) {
    const [hoveredCell, setHoveredCell] = useState<HeatMapDataPoint | null>(null);

    // Group data by week
    const weeks: HeatMapDataPoint[][] = [];
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 364); // Show last year

    let currentWeek: HeatMapDataPoint[] = [];
    for (let d = new Date(startDate); d <= today; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split("T")[0];
        const dataPoint = data.find((dp) => dp.date === dateStr) || { date: dateStr, count: 0 };

        currentWeek.push(dataPoint);

        if (currentWeek.length === 7) {
            weeks.push([...currentWeek]);
            currentWeek = [];
        }
    }

    if (currentWeek.length > 0) {
        weeks.push(currentWeek);
    }

    const getColor = (count: number) => {
        if (count === 0) return colorScale[0];
        if (count < 3) return colorScale[1];
        if (count < 6) return colorScale[2];
        if (count < 10) return colorScale[3];
        return colorScale[4];
    };

    const maxCount = Math.max(...data.map((d) => d.count));

    return (
        <div className="relative">
            {/* Months labels */}
            <div className="flex gap-[3px] mb-2 ml-12">
                {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((month, i) => (
                    <div
                        key={month}
                        className="text-xs text-slate-500"
                        style={{ width: `${(cellSize + gap) * 4}px` }}
                    >
                        {month}
                    </div>
                ))}
            </div>

            <div className="flex gap-[3px]">
                {/* Day labels */}
                <div className="flex flex-col gap-[3px] text-xs text-slate-500 justify-around pr-2">
                    <div>Mon</div>
                    <div>Wed</div>
                    <div>Fri</div>
                </div>

                {/* Heat map grid */}
                <div className="flex gap-[3px]">
                    {weeks.map((week, weekIndex) => (
                        <div key={weekIndex} className="flex flex-col gap-[3px]">
                            {week.map((day, dayIndex) => (
                                <div
                                    key={`${weekIndex}-${dayIndex}`}
                                    className="rounded-sm cursor-pointer transition-all hover:ring-2 hover:ring-slate-400"
                                    style={{
                                        width: `${cellSize}px`,
                                        height: `${cellSize}px`,
                                        backgroundColor: getColor(day.count),
                                    }}
                                    onMouseEnter={() => setHoveredCell(day)}
                                    onMouseLeave={() => setHoveredCell(null)}
                                    title={`${day.date}: ${day.count} activities`}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            {/* Tooltip */}
            {hoveredCell && (
                <div className="absolute top-0 left-0 bg-slate-900 text-white px-3 py-2 rounded-lg shadow-lg text-sm pointer-events-none z-10">
                    <div className="font-semibold">
                        {new Date(hoveredCell.date).toLocaleDateString("en-GB", {
                            weekday: "short",
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                        })}
                    </div>
                    <div className="text-slate-300">{hoveredCell.count} activities</div>
                </div>
            )}

            {/* Legend */}
            <div className="flex items-center gap-2 mt-4 text-xs text-slate-500">
                <span>Less</span>
                <div className="flex gap-1">
                    {colorScale.map((color, i) => (
                        <div
                            key={i}
                            className="rounded-sm"
                            style={{
                                width: `${cellSize}px`,
                                height: `${cellSize}px`,
                                backgroundColor: color,
                            }}
                        />
                    ))}
                </div>
                <span>More</span>
            </div>
        </div>
    );
}
