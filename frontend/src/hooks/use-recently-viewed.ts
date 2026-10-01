'use client';

import { useEffect, useState } from 'react';

const RECENTLY_VIEWED_KEY = 'recently_viewed_products';
const MAX_RECENT = 10;

export function useRecentlyViewed() {
    const [recentlyViewed, setRecentlyViewed] = useState<number[]>([]);

    // Load from localStorage on mount
    useEffect(() => {
        const saved = localStorage.getItem(RECENTLY_VIEWED_KEY);
        if (saved) {
            try {
                setRecentlyViewed(JSON.parse(saved));
            } catch (error) {
                console.error('Failed to parse recently viewed:', error);
            }
        }
    }, []);

    const addToRecentlyViewed = (productId: number) => {
        setRecentlyViewed(prev => {
            // Remove if already exists (to move to front)
            const filtered = prev.filter(id => id !== productId);
            // Add to front
            const updated = [productId, ...filtered].slice(0, MAX_RECENT);
            // Save to localStorage
            localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
            return updated;
        });
    };

    const clearRecentlyViewed = () => {
        setRecentlyViewed([]);
        localStorage.removeItem(RECENTLY_VIEWED_KEY);
    };

    return {
        recentlyViewed,
        addToRecentlyViewed,
        clearRecentlyViewed
    };
}
