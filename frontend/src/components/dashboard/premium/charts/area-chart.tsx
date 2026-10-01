/**
 * Premium Area Chart Component
 * 
 * SVG-based area chart with:
 * - Gradient fill below line
 * - Interactive tooltips on hover
 * - Animated draw-in effect
 * - Grid lines and axis labels
 * - Responsive scaling
 */

"use client";

import { useState, useRef, useEffect } from 'react';
import { usePathDrawAnimation } from '@/lib/animations';

export interface AreaChartDataPoint {
    label: string;
    value: number;
}

interface PremiumAreaChartProps {
    data: AreaChartDataPoint[];
    height?: number;
    color?: string;
    gradientFrom?: string;
    gradientTo?: string;
    showGrid?: boolean;
    showAxes?: boolean;
    animate?: boolean;
    className?: string;
}

export function PremiumAreaChart({
    data,
    height = 300,
    color = '#0891B2',
    gradientFrom = 'rgba(8, 145, 178, 0.3)',
    gradientTo = 'rgba(8, 145, 178, 0.05)',
    showGrid = true,
    showAxes = true,
    animate = true,
    className = '',
}: PremiumAreaChartProps) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const pathRef = useRef<SVGPathElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(600);

    // Responsive width
    useEffect(() => {
        if (!containerRef.current) return;

        const observer = new ResizeObserver((entries) => {
            if (entries[0]) {
                setWidth(entries[0].contentRect.width);
            }
        });

        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    // Animate path drawing
    usePathDrawAnimation(pathRef, 1500, 200);

    if (data.length === 0) return null;

    const padding = { top: 20, right: 20, bottom: 40, left: 50 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Calculate scales
    const maxValue = Math.max(...data.map((d) => d.value));
    const minValue = Math.min(...data.map((d) => d.value), 0);
    const valueRange = maxValue - minValue || 1;

    // Generate path
    const points = data.map((d, i) => {
        const x = (i / (data.length - 1)) * chartWidth;
        const y = chartHeight - ((d.value - minValue) / valueRange) * chartHeight;
        return { x, y };
    });

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartHeight} L 0 ${chartHeight} Z`;

    // Grid lines
    const gridLines = [];
    const numGridLines = 5;
    for (let i = 0; i <= numGridLines; i++) {
        const y = (i / numGridLines) * chartHeight;
        const value = maxValue - (i / numGridLines) * valueRange;
        gridLines.push({ y, value });
    }

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            <svg width={width} height={height} className="overflow-visible">
                <defs>
                    <linearGradient id="areaGradient" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor={gradientFrom} />
                        <stop offset="100%" stopColor={gradientTo} />
                    </linearGradient>
                </defs>

                <g transform={`translate(${padding.left}, ${padding.top})`}>
                    {/* Grid lines */}
                    {showGrid &&
                        gridLines.map((line, i) => (
                            <line
                                key={i}
                                x1={0}
                                y1={line.y}
                                x2={chartWidth}
                                y2={line.y}
                                stroke="#E2E8F0"
                                strokeWidth="1"
                                strokeDasharray="4 4"
                            />
                        ))}

                    {/* Area fill */}
                    <path d={areaPath} fill="url(#areaGradient)" opacity={0.8} />

                    {/* Line */}
                    <path
                        ref={animate ? pathRef : undefined}
                        d={linePath}
                        fill="none"
                        stroke={color}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />

                    {/* Data points */}
                    {points.map((point, i) => (
                        <g key={i}>
                            <circle
                                cx={point.x}
                                cy={point.y}
                                r={hoveredIndex === i ? 6 : 4}
                                fill="#fff"
                                stroke={color}
                                strokeWidth="2"
                                className="transition-all duration-200 cursor-pointer"
                                onMouseEnter={() => setHoveredIndex(i)}
                                onMouseLeave={() => setHoveredIndex(null)}
                            />
                        </g>
                    ))}

                    {/* X-axis labels */}
                    {showAxes &&
                        data.map((d, i) => {
                            const x = (i / (data.length - 1)) * chartWidth;
                            const showLabel = data.length <= 12 || i % Math.ceil(data.length / 12) === 0;

                            return showLabel ? (
                                <text
                                    key={i}
                                    x={x}
                                    y={chartHeight + 20}
                                    textAnchor="middle"
                                    className="text-xs fill-slate-500"
                                >
                                    {d.label}
                                </text>
                            ) : null;
                        })}

                    {/* Y-axis labels */}
                    {showAxes &&
                        gridLines.map((line, i) => (
                            <text
                                key={i}
                                x={-10}
                                y={line.y + 4}
                                textAnchor="end"
                                className="text-xs fill-slate-500"
                            >
                                {Math.round(line.value).toLocaleString()}
                            </text>
                        ))}
                </g>
            </svg>

            {/* Tooltip */}
            {hoveredIndex !== null && (
                <div
                    className="absolute bg-slate-900 text-white px-3 py-2 rounded-lg text-sm font-medium pointer-events-none shadow-lg"
                    style={{
                        left: padding.left + points[hoveredIndex].x,
                        top: padding.top + points[hoveredIndex].y - 40,
                        transform: 'translateX(-50%)',
                    }}
                >
                    <div className="font-semibold">{data[hoveredIndex].label}</div>
                    <div className="text-slate-300">{data[hoveredIndex].value.toLocaleString()}</div>
                </div>
            )}
        </div>
    );
}
