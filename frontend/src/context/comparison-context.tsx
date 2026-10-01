'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface ComparisonContextType {
    comparison: number[];
    addToComparison: (productId: number) => void;
    removeFromComparison: (productId: number) => void;
    clearComparison: () => void;
    isInComparison: (productId: number) => boolean;
    canAddMore: boolean;
}

const ComparisonContext = createContext<ComparisonContextType | undefined>(undefined);

const MAX_COMPARISON = 4;
const COMPARISON_KEY = 'product_comparison';

export function ComparisonProvider({ children }: { children: ReactNode }) {
    const [comparison, setComparison] = useState<number[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);

    // Load from localStorage on mount
    useEffect(() => {
        const saved = localStorage.getItem(COMPARISON_KEY);
        if (saved) {
            try {
                setComparison(JSON.parse(saved));
            } catch (error) {
                console.error('Failed to parse comparison:', error);
            }
        }
        setIsLoaded(true);
    }, []);

    // Save to localStorage whenever it changes
    useEffect(() => {
        if (isLoaded) {
            localStorage.setItem(COMPARISON_KEY, JSON.stringify(comparison));
        }
    }, [comparison, isLoaded]);

    const addToComparison = (productId: number) => {
        setComparison(prev => {
            if (prev.includes(productId)) return prev;
            if (prev.length >= MAX_COMPARISON) return prev;
            return [...prev, productId];
        });
    };

    const removeFromComparison = (productId: number) => {
        setComparison(prev => prev.filter(id => id !== productId));
    };

    const clearComparison = () => {
        setComparison([]);
    };

    const isInComparison = (productId: number) => {
        return comparison.includes(productId);
    };

    const canAddMore = comparison.length < MAX_COMPARISON;

    return (
        <ComparisonContext.Provider value={{
            comparison,
            addToComparison,
            removeFromComparison,
            clearComparison,
            isInComparison,
            canAddMore
        }}>
            {children}
        </ComparisonContext.Provider>
    );
}

export function useComparison() {
    const context = useContext(ComparisonContext);
    if (!context) {
        throw new Error('useComparison must be used within ComparisonProvider');
    }
    return context;
}
