/**
 * Premium Animation Utilities
 * 
 * A collection of reusable animation utilities for world-class dashboard interactions:
 * - Stagger animations for list items
 * - Counter animations for numbers
 * - Chart draw animations
 * - Hover lift effects
 * - Page transitions
 */

import { useEffect, useRef, useState } from 'react';

/**
 * Stagger Animation Utility
 * Returns CSS animation delay for staggered entrance effects
 * 
 * @param index - Item index in list
 * @param delayMs - Delay between each item (default: 50ms)
 * @returns CSS animation delay string
 */
export function getStaggerDelay(index: number, delayMs: number = 50): string {
    return `${index * delayMs}ms`;
}

/**
 * Counter Animation Hook
 * Smoothly animates a number from 0 to target value
 * 
 * @param target - Target number to count to
 * @param duration - Animation duration in milliseconds (default: 2000ms)
 * @param decimals - Number of decimal places (default: 0)
 * @returns Current animated value
 */
export function useCounterAnimation(
    target: number,
    duration: number = 2000,
    decimals: number = 0
): number {
    const [count, setCount] = useState(0);
    const frameRef = useRef<number | undefined>(undefined);
    const startTimeRef = useRef<number | undefined>(undefined);

    useEffect(() => {
        startTimeRef.current = undefined;

        const animate = (currentTime: number) => {
            if (!startTimeRef.current) {
                startTimeRef.current = currentTime;
            }

            const elapsed = currentTime - startTimeRef.current;
            const progress = Math.min(elapsed / duration, 1);

            // Ease out cubic for smooth deceleration
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            const currentCount = easeProgress * target;

            setCount(Number(currentCount.toFixed(decimals)));

            if (progress < 1) {
                frameRef.current = requestAnimationFrame(animate);
            }
        };

        frameRef.current = requestAnimationFrame(animate);

        return () => {
            if (frameRef.current) {
                cancelAnimationFrame(frameRef.current);
            }
        };
    }, [target, duration, decimals]);

    return count;
}

/**
 * SVG Path Draw Animation Hook
 * Progressively reveals an SVG path from 0 to full length
 * 
 * @param pathRef - React ref to SVG path element
 * @param duration - Animation duration in milliseconds (default: 1500ms)
 * @param delay - Animation delay in milliseconds (default: 0ms)
 */
export function usePathDrawAnimation(
    pathRef: React.RefObject<SVGPathElement | null>,
    duration: number = 1500,
    delay: number = 0
) {
    useEffect(() => {
        const path = pathRef.current;
        if (!path) return;

        const length = path.getTotalLength();

        // Set up the starting positions
        path.style.strokeDasharray = `${length} ${length}`;
        path.style.strokeDashoffset = `${length}`;

        // Trigger animation after delay
        const timeoutId = setTimeout(() => {
            path.style.transition = `stroke-dashoffset ${duration}ms cubic-bezier(0.4, 0, 0.2, 1)`;
            path.style.strokeDashoffset = '0';
        }, delay);

        return () => {
            clearTimeout(timeoutId);
        };
    }, [pathRef, duration, delay]);
}

/**
 * Hover Lift Effect Utility
 * CSS classes for premium hover lift animations
 */
export const hoverLift = {
    base: 'transition-all duration-300 ease-premium',
    small: 'hover:-translate-y-0.5 hover:shadow-card-hover',
    medium: 'hover:-translate-y-1 hover:shadow-card-hover',
    large: 'hover:-translate-y-2 hover:shadow-level-2',
};

/**
 * Page Transition Variants
 * Framer Motion-compatible variants (can be used with CSS animations too)
 */
export const pageTransition = {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
    transition: { duration: 0.3, ease: 'easeOut' },
};

/**
 * Fade In Animation
 * Returns CSS classes for fade-in entrance
 * 
 * @param delay - Optional delay in milliseconds
 */
export function getFadeInClasses(delay: number = 0): string {
    return `animate-enter opacity-0 ${delay > 0 ? `animation-delay-${delay}` : ''}`;
}

/**
 * Scale In Animation Hook
 * Triggers scale-in animation when element becomes visible
 * 
 * @param threshold - Intersection observer threshold (default: 0.1)
 * @returns Ref to attach to element and isVisible state
 */
export function useScaleInAnimation(threshold: number = 0.1) {
    const ref = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.disconnect();
                }
            },
            { threshold }
        );

        if (ref.current) {
            observer.observe(ref.current);
        }

        return () => observer.disconnect();
    }, [threshold]);

    return { ref, isVisible };
}

/**
 * Shimmer Animation Utility
 * CSS classes for shimmer loading effect
 */
export const shimmerClasses = 'relative overflow-hidden bg-slate-100 before:absolute before:inset-0 before:-translate-x-full before:animate-shimmer before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent';

/**
 * Progress Bar Animation Hook
 * Animates progress bar from 0 to target percentage
 * 
 * @param targetPercentage - Target percentage (0-100)
 * @param duration - Animation duration in milliseconds (default: 1000ms)
 * @returns Current animated percentage
 */
export function useProgressAnimation(
    targetPercentage: number,
    duration: number = 1000
): number {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const startTime = Date.now();

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const percent = Math.min(elapsed / duration, 1);

            // Ease out quad
            const easePercent = 1 - Math.pow(1 - percent, 2);
            const currentProgress = easePercent * targetPercentage;

            setProgress(currentProgress);

            if (percent < 1) {
                requestAnimationFrame(animate);
            }
        };

        const frame = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frame);
    }, [targetPercentage, duration]);

    return progress;
}

/**
 * Pulse Animation Utility
 * CSS classes for subtle pulse effect (for live/active indicators)
 */
export const pulseClasses = 'animate-pulse';

/**
 * Float Animation Utility
 * CSS classes for gentle floating effect
 */
export const floatClasses = 'animate-float';

/**
 * Blob Animation Utility
 * CSS classes for organic blob movement
 */
export const blobClasses = 'animate-blob';
