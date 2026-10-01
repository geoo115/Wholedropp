/**
 * Line Chart Component
 * 
 * Multi-series line chart with data points and tooltips
 * Displays trends over time with multiple datasets
 */

"use client";

import { useState } from "react";

interface LineChartDataPoint {
    label: string;
    values: number[];
}

interface LineChartProps {
    data: LineChartDataPoint[];
    series: string[];
    height?: number;
    colors?: string[];
    showGrid?: boolean;
    showPoints?: boolean;
    animate?: boolean;
}

export function LineChart({
    data,
    series,
    height = 300,
    colors = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444"],
    showGrid = true,
    showPoints = true,
    animate = true,
}: LineChartProps) {
    const [hoveredPoint, setHoveredPoint] = useState<{ seriesIndex: number; dataIndex: number } | null>(null);

    if (!data || data.length === 0) {
        return <div className="text-center text-slate-400 py-8">No data available</div>;
    }

    const maxValue = Math.max(...data.flatMap((d) => d.values));
    const minValue = Math.min(...data.flatMap((d) => d.values));
    const range = maxValue - minValue;
    const padding = range * 0.1;

    const getYPosition = (value: number) => {
        return height - ((value - minValue + padding) / (range + padding * 2)) * height;
    };

    const getXPosition = (index: number) => {
        return (index / (data.length - 1)) * 100;
    };

    return (
        <div className="relative">
            <svg width="100%" height={height} className="overflow-visible">
                {/* Grid lines */}
                {showGrid && (
                    <g className="opacity-20">
                        {[0, 25, 50, 75, 100].map((percent) => (
                            <line
                                key={percent}
                                x1="0"
                                y1={`${percent}%`}
                                x2="100%"
                                y2={`${percent}%`}
                                stroke="currentColor"
                                strokeWidth="1"
                                className="text-slate-300"
                            />
                        ))}
                    </g>
                )}

                {/* Lines and points for each series */}
                {series.map((seriesName, seriesIndex) => {
                    const points = data.map((d, i) => ({
                        x: getXPosition(i),
                        y: getYPosition(d.values[seriesIndex]),
                        value: d.values[seriesIndex],
                    }));

                    const pathD = points
                        .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x}% ${p.y}`)
                        .join(" ");

                    return (
                        <g key={seriesIndex}>
                            {/* Line */}
                            <path
                                d={pathD}
                                fill="none"
                                stroke={colors[seriesIndex]}
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className={animate ? "animate-draw-line" : ""}
                                style={{
                                    animationDelay: `${seriesIndex * 100}ms`,
                                }}
                            />

                            {/* Points */}
                            {showPoints &&
                                points.map((point, dataIndex) => (
                                    <circle
                                        key={dataIndex}
                                        cx={`${point.x}%`}
                                        cy={point.y}
                                        r={hoveredPoint?.seriesIndex === seriesIndex && hoveredPoint?.dataIndex === dataIndex ? 6 : 4}
                                        fill={colors[seriesIndex]}
                                        stroke="white"
                                        strokeWidth="2"
                                        className="cursor-pointer transition-all"
                                        onMouseEnter={() => setHoveredPoint({ seriesIndex, dataIndex })}
                                        onMouseLeave={() => setHoveredPoint(null)}
                                    />
                                ))}
                        </g>
                    );
                })}
            </svg>

            {/* Tooltip */}
            {hoveredPoint && (
                <div className="absolute top-0 left-0 bg-slate-900 text-white px-3 py-2 rounded-lg shadow-lg text-sm pointer-events-none z-10">
                    <div className="font-semibold mb-1">{data[hoveredPoint.dataIndex].label}</div>
                    <div className="flex items-center gap-2">
                        <div
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: colors[hoveredPoint.seriesIndex] }}
                        />
                        <span>{series[hoveredPoint.seriesIndex]}: {data[hoveredPoint.dataIndex].values[hoveredPoint.seriesIndex]}</span>
                    </div>
                </div>
            )}

            {/* Legend */}
            <div className="flex flex-wrap gap-4 mt-4 justify-center">
                {series.map((name, index) => (
                    <div key={index} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: colors[index] }} />
                        <span className="text-sm text-slate-600">{name}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
