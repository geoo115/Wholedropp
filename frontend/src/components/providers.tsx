"use client";

import { useState, ReactNode } from "react";
import { AuthProvider } from "@/context/auth-context";
import { CartProvider } from "@/context/cart-context";
import { ChatProvider } from "@/context/chat-context";
import { WishlistProvider } from "@/context/wishlist-context";
import { ComparisonProvider } from "@/context/comparison-context";
import { SaveForLaterProvider } from "@/context/save-for-later-context";
import { ShoppingListProvider } from "@/components/shopping-lists";
import { CompareProvider } from "@/components/products/compare";
import { NotificationProvider } from "@/contexts/notification-context";
import { Toaster } from "sonner";

export function Providers({ children }: { children: ReactNode }) {
    return (
        <AuthProvider>
            <CartProvider>
                <WishlistProvider>
                    <SaveForLaterProvider>
                        <ComparisonProvider>
                            <CompareProvider>
                                <ShoppingListProvider>
                                    <ChatProvider>
                                        <NotificationProvider>
                                            {children}
                                            <Toaster position="top-center" richColors />
                                        </NotificationProvider>
                                    </ChatProvider>
                                </ShoppingListProvider>
                            </CompareProvider>
                        </ComparisonProvider>
                    </SaveForLaterProvider>
                </WishlistProvider>
            </CartProvider>
        </AuthProvider>
    );
}

