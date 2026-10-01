/**
 * Premium Donut Chart Component
 * 
 * SVG-based donut/pie chart with:
 * - Center value display
 * - Segment hover expansion
 * - Animated segment drawing
 * - Legend with color keys
 * - Percentage labels
 */

"use client";

import { useState } from 'react';

export interface DonutChartSegment {
    label: string;
    value: number;
    color: string;
}

interface PremiumDonutChartProps {
    data: DonutChartSegment[];
    size?: number;
    innerRadius?: number;
    showLegend?: boolean;
    centerLabel?: string;
    centerValue?: string | number;
    className?: string;
}

export function PremiumDonutChart({
    data,
    size = 200,
    innerRadius = 0.6,
    showLegend = true,
    centerLabel,
    centerValue,
    className = '',
}: PremiumDonutChartProps) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    if (data.length === 0) return null;

    const total = data.reduce((sum, segment) => sum + segment.value, 0);
    const radius = size / 2;
    const innerR = radius * innerRadius;
    const center = size / 2;

    // Calculate segments
    let currentAngle = -90; // Start from top
    const segments = data.map((segment, index) => {
        const percentage = (segment.value / total) * 100;
        const angle = (segment.value / total) * 360;
        const startAngle = currentAngle;
        const endAngle = currentAngle + angle;

        const path = describeArc(center, center, radius, innerR, startAngle, endAngle);

        currentAngle += angle;

        return {
            ...segment,
            percentage,
            path,
            startAngle,
            endAngle,
        };
    });

    return (
        <div className={`flex items-center gap-8 ${className}`}>
            {/* Chart */}
            <div className="relative">
                <svg width={size} height={size} className="transform rotate-0">
                    {segments.map((segment, index) => {
                        const isHovered = hoveredIndex === index;
                        return (
                            <g key={index}>
                                <path
                                    d={segment.path}
                                    fill={segment.color}
                                    className="transition-all duration-300 cursor-pointer"
                                    opacity={hoveredIndex === null ? 1 : isHovered ? 1 : 0.5}
                                    transform={isHovered ? `scale(1.05)` : undefined}
                                    style={{ transformOrigin: `${center}px ${center}px` }}
                                    onMouseEnter={() => setHoveredIndex(index)}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                />
                            </g>
                        );
                    })}
                </svg>

                {/* Center content */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    {centerLabel && (
                        <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                            {centerLabel}
                        </div>
                    )}
                    {centerValue && (
                        <div className="text-2xl font-bold text-slate-900 mt-1">
                            {centerValue}
                        </div>
                    )}
                </div>
            </div>

            {/* Legend */}
            {showLegend && (
                <div className="space-y-2">
                    {segments.map((segment, index) => {
                        const isHovered = hoveredIndex === index;
                        return (
                            <div
                                key={index}
                                className={`flex items-center gap-3 cursor-pointer transition-opacity ${hoveredIndex === null ? 'opacity-100' : isHovered ? 'opacity-100' : 'opacity-50'
                                    }`}
                                onMouseEnter={() => setHoveredIndex(index)}
                                onMouseLeave={() => setHoveredIndex(null)}
                            >
                                <div
                                    className="w-3 h-3 rounded-full shrink-0"
                                    style={{ backgroundColor: segment.color }}
                                />
                                <div className="flex-1">
                                    <div className="text-sm font-medium text-slate-900">{segment.label}</div>
                                    <div className="text-xs text-slate-500">
                                        {segment.value.toLocaleString()} ({segment.percentage.toFixed(1)}%)
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

/**
 * Helper function to describe an arc path for SVG
 */
function describeArc(
    x: number,
    y: number,
    outerRadius: number,
    innerRadius: number,
    startAngle: number,
    endAngle: number
): string {
    const start = polarToCartesian(x, y, outerRadius, endAngle);
    const end = polarToCartesian(x, y, outerRadius, startAngle);
    const innerStart = polarToCartesian(x, y, innerRadius, endAngle);
    const innerEnd = polarToCartesian(x, y, innerRadius, startAngle);

    const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';

    const d = [
        'M',
        start.x,
        start.y,
        'A',
        outerRadius,
        outerRadius,
        0,
        largeArcFlag,
        0,
        end.x,
        end.y,
        'L',
        innerEnd.x,
        innerEnd.y,
        'A',
        innerRadius,
        innerRadius,
        0,
        largeArcFlag,
        1,
        innerStart.x,
        innerStart.y,
        'Z',
    ].join(' ');

    return d;
}

function polarToCartesian(
    centerX: number,
    centerY: number,
    radius: number,
    angleInDegrees: number
): { x: number; y: number } {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;

    return {
        x: centerX + radius * Math.cos(angleInRadians),
        y: centerY + radius * Math.sin(angleInRadians),
    };
}
