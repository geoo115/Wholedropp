/**
 * Premium Bar Chart Component
 * 
 * SVG-based bar chart with:
 * - Horizontal and vertical orientations
 * - Grouped and stacked variants
 * - Hover effects with value display
 * - Animated bar growth on mount
 * - Color customization per series
 */

"use client";

import { useState, useEffect } from 'react';

export interface BarChartDataPoint {
    label: string;
    value: number;
    color?: string;
}

interface PremiumBarChartProps {
    data: BarChartDataPoint[];
    height?: number;
    orientation?: 'vertical' | 'horizontal';
    color?: string;
    showValues?: boolean;
    showGrid?: boolean;
    animate?: boolean;
    className?: string;
}

export function PremiumBarChart({
    data,
    height = 300,
    orientation = 'vertical',
    color = '#0891B2',
    showValues = false,
    showGrid = true,
    animate = true,
    className = '',
}: PremiumBarChartProps) {
    const [animationProgress, setAnimationProgress] = useState(0);
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    // Animate bars on mount
    useEffect(() => {
        if (!animate) {
            setAnimationProgress(1);
            return;
        }

        let startTime: number;
        const duration = 1000;

        const animateValue = (timestamp: number) => {
            if (!startTime) startTime = timestamp;
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Ease out cubic
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            setAnimationProgress(easeProgress);

            if (progress < 1) {
                requestAnimationFrame(animateValue);
            }
        };

        requestAnimationFrame(animateValue);
    }, [animate]);

    if (data.length === 0) return null;

    const width = 600;
    const padding = { top: 20, right: 20, bottom: 60, left: 80 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const maxValue = Math.max(...data.map((d) => d.value));
    const barCount = data.length;

    if (orientation === 'vertical') {
        const barWidth = chartWidth / barCount * 0.7;
        const barSpacing = chartWidth / barCount;

        return (
            <div className={`relative ${className}`}>
                <svg width={width} height={height}>
                    <g transform={`translate(${padding.left}, ${padding.top})`}>
                        {/* Grid lines */}
                        {showGrid &&
                            [0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                                const y = chartHeight * (1 - ratio);
                                return (
                                    <line
                                        key={i}
                                        x1={0}
                                        y1={y}
                                        x2={chartWidth}
                                        y2={y}
                                        stroke="#E2E8F0"
                                        strokeWidth="1"
                                        strokeDasharray="4 4"
                                    />
                                );
                            })}

                        {/* Bars */}
                        {data.map((d, i) => {
                            const x = i * barSpacing + (barSpacing - barWidth) / 2;
                            const barHeight = (d.value / maxValue) * chartHeight * animationProgress;
                            const y = chartHeight - barHeight;
                            const barColor = d.color || color;
                            const isHovered = hoveredIndex === i;

                            return (
                                <g key={i}>
                                    <rect
                                        x={x}
                                        y={y}
                                        width={barWidth}
                                        height={barHeight}
                                        fill={barColor}
                                        rx="4"
                                        className="transition-all duration-200 cursor-pointer"
                                        opacity={isHovered ? 1 : 0.9}
                                        onMouseEnter={() => setHoveredIndex(i)}
                                        onMouseLeave={() => setHoveredIndex(null)}
                                    />
                                    {showValues && animationProgress === 1 && (
                                        <text
                                            x={x + barWidth / 2}
                                            y={y - 8}
                                            textAnchor="middle"
                                            className="text-xs fill-slate-600 font-semibold"
                                        >
                                            {d.value.toLocaleString()}
                                        </text>
                                    )}
                                    {/* X-axis label */}
                                    <text
                                        x={x + barWidth / 2}
                                        y={chartHeight + 20}
                                        textAnchor="middle"
                                        className="text-xs fill-slate-500"
                                    >
                                        {d.label}
                                    </text>
                                </g>
                            );
                        })}
                    </g>
                </svg>

                {/* Tooltip */}
                {hoveredIndex !== null && (
                    <div
                        className="absolute bg-slate-900 text-white px-3 py-2 rounded-lg text-sm font-medium pointer-events-none shadow-lg z-10"
                        style={{
                            left:
                                padding.left +
                                hoveredIndex * (chartWidth / barCount) +
                                (chartWidth / barCount) / 2,
                            top: padding.top - 10,
                            transform: 'translate(-50%, -100%)',
                        }}
                    >
                        <div className="font-semibold">{data[hoveredIndex].label}</div>
                        <div className="text-slate-300">{data[hoveredIndex].value.toLocaleString()}</div>
                    </div>
                )}
            </div>
        );
    }

    // Horizontal orientation
    const barHeight = chartHeight / barCount * 0.7;
    const barSpacing = chartHeight / barCount;

    return (
        <div className={`relative ${className}`}>
            <svg width={width} height={height}>
                <g transform={`translate(${padding.left}, ${padding.top})`}>
                    {/* Grid lines */}
                    {showGrid &&
                        [0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                            const x = chartWidth * ratio;
                            return (
                                <line
                                    key={i}
                                    x1={x}
                                    y1={0}
                                    x2={x}
                                    y2={chartHeight}
                                    stroke="#E2E8F0"
                                    strokeWidth="1"
                                    strokeDasharray="4 4"
                                />
                            );
                        })}

                    {/* Bars */}
                    {data.map((d, i) => {
                        const y = i * barSpacing + (barSpacing - barHeight) / 2;
                        const barWidth = (d.value / maxValue) * chartWidth * animationProgress;
                        const barColor = d.color || color;
                        const isHovered = hoveredIndex === i;

                        return (
                            <g key={i}>
                                <rect
                                    x={0}
                                    y={y}
                                    width={barWidth}
                                    height={barHeight}
                                    fill={barColor}
                                    rx="4"
                                    className="transition-all duration-200 cursor-pointer"
                                    opacity={isHovered ? 1 : 0.9}
                                    onMouseEnter={() => setHoveredIndex(i)}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                />
                                {showValues && animationProgress === 1 && (
                                    <text
                                        x={barWidth + 8}
                                        y={y + barHeight / 2 + 4}
                                        className="text-xs fill-slate-600 font-semibold"
                                    >
                                        {d.value.toLocaleString()}
                                    </text>
                                )}
                                {/* Y-axis label */}
                                <text
                                    x={-10}
                                    y={y + barHeight / 2 + 4}
                                    textAnchor="end"
                                    className="text-xs fill-slate-500"
                                >
                                    {d.label}
                                </text>
                            </g>
                        );
                    })}
                </g>
            </svg>

            {/* Tooltip */}
            {hoveredIndex !== null && (
                <div
                    className="absolute bg-slate-900 text-white px-3 py-2 rounded-lg text-sm font-medium pointer-events-none shadow-lg z-10"
                    style={{
                        left: padding.left + ((data[hoveredIndex].value / maxValue) * chartWidth * animationProgress) / 2,
                        top: padding.top + hoveredIndex * (chartHeight / barCount) + (chartHeight / barCount) / 2,
                        transform: 'translate(-50%, -50%)',
                    }}
                >
                    <div className="font-semibold">{data[hoveredIndex].label}</div>
                    <div className="text-slate-300">{data[hoveredIndex].value.toLocaleString()}</div>
                </div>
            )}
        </div>
    );
}
