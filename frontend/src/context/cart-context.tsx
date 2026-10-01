"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, Cart, CartItem as ApiCartItem, VendorCart, Product } from "@/lib/api";
import { useAuth } from "./auth-context";

interface CartContextType {
    cart: Cart | null;
    items: ApiCartItem[]; // Added: top-level items array for convenience
    loading: boolean;
    addToCart: (product: Product, quantity?: number, variantId?: number) => Promise<void>;
    removeFromCart: (productId: number, variantId?: number) => Promise<void>;
    updateQuantity: (productId: number, quantity: number, variantId?: number) => Promise<void>;
    clearCart: () => Promise<void>;
    refreshCart: () => Promise<void>;
    totalItems: number;
    subtotal: number;
    vendorCarts: VendorCart[];
}

const CartContext = createContext<CartContextType>({
    cart: null,
    items: [],
    loading: true,
    addToCart: async () => { },
    removeFromCart: async () => { },
    updateQuantity: async () => { },
    clearCart: async () => { },
    refreshCart: async () => { },
    totalItems: 0,
    subtotal: 0,
    vendorCarts: [],
});

export function CartProvider({ children }: { children: ReactNode }) {
    const { user, isAuthReady } = useAuth();
    const [cart, setCart] = useState<Cart | null>(null);
    const [loading, setLoading] = useState(true);

    // Load cart from backend when user logs in
    useEffect(() => {
        console.log("CartProvider effect: isAuthReady", isAuthReady, "user", user);
        if (!isAuthReady) return;

        if (user) {
            console.log("CartProvider: loading cart");
            loadCart();
        } else {
            // If not logged in, clear cart state but keep localStorage as fallback
            setCart(null);
            setLoading(false);
        }
    }, [user, isAuthReady]);

    const loadCart = async () => {
        if (!user) return;

        try {
            setLoading(true);
            const response = await api.getCart();
            if (response.success && response.data) {
                setCart(response.data);

                // Sync with localStorage for offline access
                localStorage.setItem("cart_backup", JSON.stringify(response.data));
            }
        } catch (err) {
            console.error("Failed to load cart", err);

            // Fallback to localStorage if backend fails
            const backup = localStorage.getItem("cart_backup");
            if (backup) {
                try {
                    setCart(JSON.parse(backup));
                } catch (e) {
                    console.error("Failed to parse cart backup", e);
                }
            }
        } finally {
            setLoading(false);
        }
    };

    const addToCart = async (product: Product, quantity = 1, variantId?: number) => {
        if (!user) {
            // For unauthenticated users, show a message or redirect to login
            throw new Error("Please log in to add items to cart");
        }

        try {
            const response = await api.addToCart(product.id, quantity, variantId);
            if (response.success && response.data) {
                setCart(response.data);

                // Update localStorage backup
                localStorage.setItem("cart_backup", JSON.stringify(response.data));
            } else {
                throw new Error(response.error || "Failed to add item to cart");
            }
        } catch (err) {
            console.error("Add to cart failed", err);
            throw err;
        }
    };

    const removeFromCart = async (productId: number, variantId?: number) => {
        if (!user) return;

        try {
            const response = await api.removeFromCart(productId, variantId);
            if (response.success) {
                await loadCart(); // Reload cart after removal
            }
        } catch (err) {
            console.error("Remove from cart failed", err);
            throw err;
        }
    };

    const updateQuantity = async (productId: number, quantity: number, variantId?: number) => {
        if (!user) return;

        if (quantity < 1) {
            await removeFromCart(productId);
            return;
        }

        try {
            const response = await api.updateCartItem(productId, quantity, variantId);
            if (response.success && response.data) {
                setCart(response.data);
                localStorage.setItem("cart_backup", JSON.stringify(response.data));
            }
        } catch (err) {
            console.error("Update quantity failed", err);
            throw err;
        }
    };

    const clearCart = async () => {
        if (!user) return;

        try {
            const response = await api.clearCart();
            if (response.success) {
                setCart({ items: [], subtotal: 0, vendor_carts: [] });
                localStorage.removeItem("cart_backup");
            }
        } catch (err) {
            console.error("Clear cart failed", err);
            throw err;
        }
    };

    const refreshCart = async () => {
        await loadCart();
    };

    const items = cart?.items || [];
    const totalItems = items.reduce((acc, item) => acc + item.quantity, 0) || 0;
    const subtotal = cart?.subtotal || 0;
    const vendorCarts = cart?.vendor_carts || [];

    return (
        <CartContext.Provider
            value={{
                cart,
                items,
                loading,
                addToCart,
                removeFromCart,
                updateQuantity,
                clearCart,
                refreshCart,
                totalItems,
                subtotal,
                vendorCarts,
            }}
        >
            {children}
        </CartContext.Provider>
    );
}

export const useCart = () => useContext(CartContext);
