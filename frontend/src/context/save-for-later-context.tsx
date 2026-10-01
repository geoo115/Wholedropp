"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { Product } from "@/lib/api";

export interface SavedItem {
    id: number;
    product: Product;
    savedAt: number;
}

interface SaveForLaterContextType {
    items: SavedItem[];
    saveForLater: (product: Product) => void;
    moveToCart: (productId: number) => void;
    removeItem: (productId: number) => void;
    isItemSaved: (productId: number) => boolean;
    itemCount: number;
}

const SaveForLaterContext = createContext<SaveForLaterContextType | undefined>(undefined);

const STORAGE_KEY = "saved_for_later";

export function SaveForLaterProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<SavedItem[]>([]);
    const [mounted, setMounted] = useState(false);

    // Load from localStorage on mount
    useEffect(() => {
        setMounted(true);
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                setItems(Array.isArray(parsed) ? parsed : []);
            }
        } catch (error) {
            console.error("Failed to load saved items:", error);
        }
    }, []);

    // Save to localStorage whenever items change
    useEffect(() => {
        if (mounted) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        }
    }, [items, mounted]);

    const saveForLater = useCallback((product: Product) => {
        setItems((prev) => {
            // Don't add if already exists
            if (prev.some((item) => item.product.id === product.id)) {
                return prev;
            }
            return [
                ...prev,
                {
                    id: Date.now(),
                    product,
                    savedAt: Date.now(),
                },
            ];
        });
    }, []);

    const moveToCart = useCallback((productId: number) => {
        // This is handled externally - just remove from saved
        setItems((prev) => prev.filter((item) => item.product.id !== productId));
    }, []);

    const removeItem = useCallback((productId: number) => {
        setItems((prev) => prev.filter((item) => item.product.id !== productId));
    }, []);

    const isItemSaved = useCallback(
        (productId: number) => items.some((item) => item.product.id === productId),
        [items]
    );

    return (
        <SaveForLaterContext.Provider
            value={{
                items,
                saveForLater,
                moveToCart,
                removeItem,
                isItemSaved,
                itemCount: items.length,
            }}
        >
            {children}
        </SaveForLaterContext.Provider>
    );
}

export function useSaveForLater() {
    const context = useContext(SaveForLaterContext);
    if (!context) {
        throw new Error("useSaveForLater must be used within a SaveForLaterProvider");
    }
    return context;
}
