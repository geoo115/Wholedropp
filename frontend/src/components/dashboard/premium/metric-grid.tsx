/**
 * Premium Metric Grid Component
 * 
 * Responsive grid of mini-metrics with:
 * - Auto-responsive columns (2-4 based on screen size)
 * - Optional inline sparklines
 * - Trend indicators (up/down arrows)
 * - Compact design for dense information
 */

"use client";

import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useCounterAnimation } from '@/lib/animations';

interface MetricItem {
    id: string | number;
    label: string;
    value: number;
    prefix?: string;
    suffix?: string;
    decimals?: number;
    trend?: 'up' | 'down' | 'neutral';
    trendValue?: string;
    icon?: LucideIcon;
    iconColor?: string;
    sparkline?: number[];
}

interface PremiumMetricGridProps {
    metrics: MetricItem[];
    columns?: 2 | 3 | 4;
    className?: string;
}

export function PremiumMetricGrid({
    metrics,
    columns = 4,
    className = '',
}: PremiumMetricGridProps) {
    const gridCols = {
        2: 'grid-cols-1 sm:grid-cols-2',
        3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    };

    return (
        <div className={`grid gap-4 ${gridCols[columns]} ${className}`}>
            {metrics.map((metric) => (
                <MetricCard key={metric.id} metric={metric} />
            ))}
        </div>
    );
}

interface MetricCardProps {
    metric: MetricItem;
}

function MetricCard({ metric }: MetricCardProps) {
    const animatedValue = useCounterAnimation(metric.value, 1500, metric.decimals || 0);
    const Icon = metric.icon;

    const trendIcons = {
        up: TrendingUp,
        down: TrendingDown,
        neutral: Minus,
    };

    const trendColors = {
        up: 'text-emerald-600',
        down: 'text-red-600',
        neutral: 'text-slate-400',
    };

    const TrendIcon = metric.trend ? trendIcons[metric.trend] : null;

    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm transition-all duration-200">
            <div className="flex items-start justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {metric.label}
                </span>
                {Icon && (
                    <div className={`p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 ${metric.iconColor || 'text-slate-600 dark:text-slate-400'}`}>
                        <Icon className="h-3.5 w-3.5" />
                    </div>
                )}
            </div>

            <div className="flex items-end justify-between">
                <div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                        {metric.prefix}
                        {animatedValue.toLocaleString()}
                        {metric.suffix}
                    </div>

                    {metric.trend && metric.trendValue && (
                        <div className="flex items-center gap-1 mt-1">
                            {TrendIcon && <TrendIcon className={`h-3 w-3 ${trendColors[metric.trend]}`} />}
                            <span className={`text-xs font-semibold ${trendColors[metric.trend]}`}>
                                {metric.trendValue}
                            </span>
                        </div>
                    )}
                </div>

                {metric.sparkline && metric.sparkline.length > 0 && (
                    <MiniSparkline data={metric.sparkline} trend={metric.trend} />
                )}
            </div>
        </div>
    );
}

/**
 * Mini Sparkline for Metric Cards
 */
interface MiniSparklineProps {
    data: number[];
    trend?: 'up' | 'down' | 'neutral';
}

function MiniSparkline({ data, trend }: MiniSparklineProps) {
    if (data.length < 2) return null;

    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;
    const width = 60;
    const height = 24;

    const points = data
        .map((value, index) => {
            const x = (index / (data.length - 1)) * width;
            const y = height - ((value - min) / range) * height;
            return `${x},${y}`;
        })
        .join(' ');

    const strokeColor = trend === 'up'
        ? '#059669'
        : trend === 'down'
            ? '#DC2626'
            : '#64748B';

    return (
        <svg width={width} height={height} className="opacity-60">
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
