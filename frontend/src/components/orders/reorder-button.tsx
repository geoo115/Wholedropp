"use client";

import { useState } from "react";
import { RefreshCw, ShoppingCart, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/context/cart-context";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ReorderButtonProps {
    orderId: number;
    orderItems?: Array<{
        product_id: number;
        quantity: number;
        product?: {
            id: number;
            name?: string;
            our_price?: number;
            unit_price?: number;
            vendor_id?: number;
            vendor_name?: string;
            image_url?: string;
        };
    }>;
    variant?: "button" | "icon" | "text";
    size?: "sm" | "md" | "lg";
    className?: string;
    onSuccess?: () => void;
}

export function ReorderButton({
    orderId,
    orderItems,
    variant = "button",
    size = "md",
    className,
    onSuccess,
}: ReorderButtonProps) {
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const { addToCart } = useCart();

    const handleReorder = async () => {
        setLoading(true);

        try {
            let items = orderItems;

            // If items not provided, fetch the order
            if (!items) {
                const orderRes = await api.getOrder(orderId);
                if (orderRes.success && orderRes.data?.items) {
                    items = orderRes.data.items;
                } else {
                    throw new Error("Failed to fetch order details");
                }
            }

            if (!items || items.length === 0) {
                toast.error("No items to reorder");
                return;
            }

            let addedCount = 0;
            let failedCount = 0;

            for (const item of items) {
                if (item.product && item.product.id) {
                    try {
                        addToCart(item.product as any, item.quantity);
                        addedCount++;
                    } catch {
                        failedCount++;
                    }
                } else if (item.product_id) {
                    // Fetch product details if not available
                    try {
                        const productRes = await api.getProduct(item.product_id);
                        if (productRes.success && productRes.data) {
                            addToCart(productRes.data, item.quantity);
                            addedCount++;
                        } else {
                            failedCount++;
                        }
                    } catch {
                        failedCount++;
                    }
                }
            }

            if (addedCount > 0) {
                setSuccess(true);
                toast.success(`Added ${addedCount} item${addedCount > 1 ? "s" : ""} to cart`, {
                    description: failedCount > 0 ? `${failedCount} item(s) unavailable` : undefined,
                });
                onSuccess?.();

                // Reset success state after a delay
                setTimeout(() => setSuccess(false), 3000);
            } else {
                toast.error("Could not add any items to cart");
            }
        } catch (err) {
            console.error("Reorder error:", err);
            toast.error("Failed to reorder. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    if (variant === "icon") {
        return (
            <Button
                variant="ghost"
                size="sm"
                onClick={handleReorder}
                disabled={loading || success}
                className={cn("h-9 w-9 p-0", className)}
                title="Reorder"
            >
                {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                ) : success ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                    <RefreshCw className="h-4 w-4" />
                )}
            </Button>
        );
    }

    if (variant === "text") {
        return (
            <button
                onClick={handleReorder}
                disabled={loading || success}
                className={cn(
                    "text-sm font-medium text-primary-600 hover:text-primary-700 flex items-center gap-1.5",
                    (loading || success) && "opacity-60 cursor-not-allowed",
                    className
                )}
            >
                {loading ? (
                    <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Adding...
                    </>
                ) : success ? (
                    <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        Added!
                    </>
                ) : (
                    <>
                        <RefreshCw className="h-3.5 w-3.5" />
                        Reorder
                    </>
                )}
            </button>
        );
    }

    // Default button variant
    const sizeClasses = {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-base",
    };

    return (
        <Button
            onClick={handleReorder}
            disabled={loading || success}
            className={cn(sizeClasses[size], className)}
            variant={success ? "outline" : "primary"}
        >
            {loading ? (
                <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Adding...
                </>
            ) : success ? (
                <>
                    <Check className="h-4 w-4 mr-2 text-emerald-500" />
                    Added to Cart
                </>
            ) : (
                <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Reorder
                </>
            )}
        </Button>
    );
}

// Quick reorder card for dashboard
interface ReorderCardProps {
    order: {
        id: number;
        order_number: string;
        created_at: string;
        total_amount: number;
        items?: Array<{
            product_id: number;
            quantity: number;
            product?: any;
        }>;
    };
    className?: string;
}

export function ReorderCard({ order, className }: ReorderCardProps) {
    const itemCount = order.items?.length || 0;
    const formattedDate = new Date(order.created_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
    });

    return (
        <div className={cn(
            "flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200 hover:border-primary-200 hover:shadow-sm transition-all",
            className
        )}>
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center">
                    <ShoppingCart className="h-5 w-5 text-primary-500" />
                </div>
                <div>
                    <p className="font-medium text-slate-900">Order #{order.order_number}</p>
                    <p className="text-xs text-slate-500">
                        {formattedDate} · {itemCount} item{itemCount !== 1 ? "s" : ""} · £{order.total_amount.toFixed(2)}
                    </p>
                </div>
            </div>
            <ReorderButton
                orderId={order.id}
                orderItems={order.items}
                variant="text"
            />
        </div>
    );
}
