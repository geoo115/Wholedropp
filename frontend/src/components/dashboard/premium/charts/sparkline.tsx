/**
 * Premium Sparkline Chart Component
 * 
 * Inline mini-charts with:
 * - Compact line/area representation
 * - No axes or labels (just the trend)
 * - Accent color on positive/negative trends
 * - Fits within text line height
 */

"use client";

interface PremiumSparklineProps {
    data: number[];
    width?: number;
    height?: number;
    color?: string;
    fillArea?: boolean;
    className?: string;
}

export function PremiumSparkline({
    data,
    width = 100,
    height = 32,
    color,
    fillArea = false,
    className = '',
}: PremiumSparklineProps) {
    if (data.length < 2) return null;

    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;

    // Determine trend color if not specified
    const trend = data[data.length - 1] > data[0] ? 'up' : 'down';
    const defaultColor = trend === 'up' ? '#059669' : '#DC2626';
    const strokeColor = color || defaultColor;

    const points = data
        .map((value, index) => {
            const x = (index / (data.length - 1)) * width;
            const y = height - ((value - min) / range) * height;
            return `${x},${y}`;
        })
        .join(' ');

    const linePath = data
        .map((value, index) => {
            const x = (index / (data.length - 1)) * width;
            const y = height - ((value - min) / range) * height;
            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
        })
        .join(' ');

    const areaPath = fillArea
        ? `${linePath} L ${width} ${height} L 0 ${height} Z`
        : null;

    return (
        <svg width={width} height={height} className={`inline-block ${className}`}>
            {fillArea && areaPath && (
                <path d={areaPath} fill={strokeColor} opacity={0.2} />
            )}
            <polyline
                points={points}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
