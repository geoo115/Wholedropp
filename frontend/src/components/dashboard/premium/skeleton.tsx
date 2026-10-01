/**
 * Premium Skeleton Component
 * 
 * Shimmer loading states with:
 * - Pre-built skeletons for common patterns
 * - Customizable shimmer animation
 * - Gradient shimmer effect
 */

"use client";

interface PremiumSkeletonProps {
    variant?: 'text' | 'circle' | 'card' | 'stat' | 'table' | 'chart';
    width?: string;
    height?: string;
    className?: string;
    count?: number;
}

export function PremiumSkeleton({
    variant = 'text',
    width,
    height,
    className = '',
    count = 1,
}: PremiumSkeletonProps) {
    const baseClasses = 'animate-shimmer bg-slate-100 rounded relative overflow-hidden';

    const shimmerOverlay = (
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
    );

    // Skeleton variants
    const variants = {
        text: (
            <div
                className={`${baseClasses} h-4 ${className}`}
                style={{ width: width || '100%', height: height || '1rem' }}
            >
                {shimmerOverlay}
            </div>
        ),
        circle: (
            <div
                className={`${baseClasses} rounded-full ${className}`}
                style={{ width: width || '3rem', height: height || '3rem' }}
            >
                {shimmerOverlay}
            </div>
        ),
        card: (
            <div className={`space-y-4 ${className}`}>
                <div className={`${baseClasses} h-48`}>{shimmerOverlay}</div>
                <div className={`${baseClasses} h-4 w-3/4`}>{shimmerOverlay}</div>
                <div className={`${baseClasses} h-4 w-1/2`}>{shimmerOverlay}</div>
            </div>
        ),
        stat: (
            <div className={`space-y-3 ${className}`}>
                <div className={`${baseClasses} h-3 w-24`}>{shimmerOverlay}</div>
                <div className={`${baseClasses} h-8 w-32`}>{shimmerOverlay}</div>
                <div className={`${baseClasses} h-3 w-20`}>{shimmerOverlay}</div>
            </div>
        ),
        table: (
            <div className={`space-y-2 ${className}`}>
                {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex gap-4">
                        <div className={`${baseClasses} h-10 flex-1`}>{shimmerOverlay}</div>
                        <div className={`${baseClasses} h-10 w-24`}>{shimmerOverlay}</div>
                        <div className={`${baseClasses} h-10 w-32`}>{shimmerOverlay}</div>
                    </div>
                ))}
            </div>
        ),
        chart: (
            <div className={`${baseClasses} h-64 ${className}`}>
                {shimmerOverlay}
            </div>
        ),
    };

    const skeleton = variants[variant];

    if (count > 1) {
        return (
            <div className="space-y-4">
                {[...Array(count)].map((_, i) => (
                    <div key={i}>{skeleton}</div>
                ))}
            </div>
        );
    }

    return skeleton;
}

/**
 * Skeleton Line - For custom skeletons
 */
interface SkeletonLineProps {
    width?: string;
    height?: string;
    className?: string;
}

export function SkeletonLine({
    width = '100%',
    height = '1rem',
    className = '',
}: SkeletonLineProps) {
    return (
        <div
            className={`animate-shimmer bg-slate-100 rounded relative overflow-hidden ${className}`}
            style={{ width, height }}
        >
            <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
        </div>
    );
}
