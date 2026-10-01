/**
 * Premium Stat Card Component
 * 
 * A world-class KPI card with:
 * - Gradient backgrounds and glassmorphism effects
 * - Animated counter
 * - Optional sparkline chart
 * - Customizable icons
 * - Hover lift animations
 * - Comparison values
 */

"use client";

import { useCounterAnimation } from '@/lib/animations';
import { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';

interface PremiumStatCardProps {
    title: string;
    value: number;
    prefix?: string;
    suffix?: string;
    decimals?: number;
    icon?: LucideIcon;
    iconColor?: string;
    trend?: 'up' | 'down' | 'neutral';
    trendValue?: string;
    trendLabel?: string;
    sparklineData?: number[];
    variant?: 'default' | 'gradient' | 'glass';
    className?: string;
}

export function PremiumStatCard({
    title,
    value,
    prefix = '',
    suffix = '',
    decimals = 0,
    icon: Icon,
    iconColor = 'text-primary-600',
    trend,
    trendValue,
    trendLabel,
    sparklineData,
    variant = 'default',
    className = '',
}: PremiumStatCardProps) {
    const animatedValue = useCounterAnimation(value, 2000, decimals);

    const trendColors = {
        up: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800',
        down: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800',
        neutral: 'text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
    };

    const variantClasses = {
        default: 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700',
        gradient: 'bg-gradient-to-br from-primary-600 to-primary-700 text-white border-0',
        glass: 'glass-card',
    };

    return (
        <div
            className={`
        ${variantClasses[variant]}
        rounded-2xl p-6 
        transition-all duration-300 ease-premium
        hover:-translate-y-1 hover:shadow-card-hover
        relative overflow-hidden
        ${className}
      `}
        >
            {/* Background decoration for gradient variant */}
            {variant === 'gradient' && (
                <div className="absolute top-0 right-0 opacity-10">
                    {Icon && <Icon className="h-32 w-32" />}
                </div>
            )}

            {/* Header */}
            <div className="flex items-start justify-between mb-4 relative z-10">
                <div>
                    <p
                        className={`text-sm font-semibold uppercase tracking-wider ${variant === 'gradient' ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                            }`}
                    >
                        {title}
                    </p>
                </div>
                {Icon && (
                    <div
                        className={`
              p-3 rounded-xl
              ${variant === 'gradient'
                                ? 'bg-white/10'
                                : `bg-slate-50 dark:bg-slate-800 ${iconColor}`
                            }
            `}
                    >
                        <Icon className="h-5 w-5" />
                    </div>
                )}
            </div>

            {/* Main Value */}
            <div className="mb-4 relative z-10">
                <div
                    className={`text-4xl font-bold tracking-tight ${variant === 'gradient' ? 'text-white' : 'text-slate-900 dark:text-white'
                        }`}
                >
                    {prefix}
                    {animatedValue.toLocaleString()}
                    {suffix}
                </div>
            </div>

            {/* Trend & Sparkline */}
            <div className="flex items-center justify-between relative z-10">
                {/* Trend Indicator */}
                {trend && trendValue && (
                    <div className="flex items-center gap-2">
                        <span
                            className={`
                inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold
                border ${trendColors[trend]}
              `}
                        >
                            {trend === 'up' && '↑'}
                            {trend === 'down' && '↓'}
                            {trend === 'neutral' && '→'}
                            {trendValue}
                        </span>
                        {trendLabel && (
                            <span
                                className={`text-xs ${variant === 'gradient' ? 'text-white/70' : 'text-slate-500 dark:text-slate-400'
                                    }`}
                            >
                                {trendLabel}
                            </span>
                        )}
                    </div>
                )}

                {/* Mini Sparkline */}
                {sparklineData && sparklineData.length > 0 && (
                    <MiniSparkline
                        data={sparklineData}
                        color={variant === 'gradient' ? 'white' : undefined}
                    />
                )}
            </div>
        </div>
    );
}

/**
 * Mini Sparkline Component
 * Simple inline chart for stat cards
 */
interface MiniSparklineProps {
    data: number[];
    color?: string;
    width?: number;
    height?: number;
}

function MiniSparkline({
    data,
    color = '#0891B2',
    width = 80,
    height = 24,
}: MiniSparklineProps) {
    if (data.length < 2) return null;

    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;

    const points = data
        .map((value, index) => {
            const x = (index / (data.length - 1)) * width;
            const y = height - ((value - min) / range) * height;
            return `${x},${y}`;
        })
        .join(' ');

    return (
        <svg width={width} height={height} className="opacity-70">
            <polyline
                points={points}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
