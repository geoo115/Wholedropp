/**
 * Haptic Feedback Hook
 * 
 * Provides tactile feedback for mobile devices using the Vibration API.
 * Gracefully degrades on devices without vibration support.
 * 
 * @example
 * const { trigger } = useHaptic();
 * trigger('success'); // Vibrates with success pattern
 */

'use client';

import { useCallback } from 'react';

type HapticPattern = 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning';

interface HapticPatternConfig {
    pattern: number | number[];
    description: string;
}

const HAPTIC_PATTERNS: Record<HapticPattern, HapticPatternConfig> = {
    light: {
        pattern: [10],
        description: 'Quick tap for subtle feedback',
    },
    medium: {
        pattern: [30],
        description: 'Medium tap for standard interactions',
    },
    heavy: {
        pattern: [50],
        description: 'Strong tap for important actions',
    },
    success: {
        pattern: [10, 50, 10],
        description: 'Double tap pattern for successful actions',
    },
    error: {
        pattern: [50, 30, 50, 30, 50],
        description: 'Triple buzz for errors',
    },
    warning: {
        pattern: [30, 50, 30],
        description: 'Alert pattern for warnings',
    },
};

export function useHaptic() {
    const isSupported = useCallback(() => {
        return typeof window !== 'undefined' && 'vibrate' in navigator;
    }, []);

    const trigger = useCallback((pattern: HapticPattern) => {
        if (!isSupported()) {
            // Silently fail on unsupported devices
            return;
        }

        const config = HAPTIC_PATTERNS[pattern];

        try {
            navigator.vibrate(config.pattern);
        } catch (error) {
            // Silently catch any vibration errors
            console.debug('Haptic feedback failed:', error);
        }
    }, [isSupported]);

    const cancel = useCallback(() => {
        if (!isSupported()) return;

        try {
            navigator.vibrate(0);
        } catch (error) {
            console.debug('Haptic cancel failed:', error);
        }
    }, [isSupported]);

    return {
        trigger,
        cancel,
        isSupported: isSupported(),
    };
}
