"use client";

import { useState, useEffect } from "react";
import { useSwipeable } from "react-swipeable";
import { Clock, ShoppingCart, X, ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";

interface ReorderItem {
    product: {
        id: number;
        name: string;
        price: number;
        image_url: string;
        stock_quantity: number;
    };
    last_order_date: string;
    days_until_due: number;
    average_quantity: number;
    total_orders: number;
    is_overdue: boolean;
}

export function SmartReorderCarousel() {
    const [items, setItems] = useState<ReorderItem[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState<number | null>(null);

    useEffect(() => {
        fetchSuggestions();
    }, []);

    const fetchSuggestions = async () => {
        try {
            const res = await fetch("/api/reorder/suggestions");
            const data = await res.json();
            setItems(data.suggestions || []);
        } catch (error) {
            console.error("Failed to fetch reorder suggestions:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddToCart = async (item: ReorderItem) => {
        setAdding(item.product.id);
        try {
            await fetch("/api/reorder/quick-add", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    product_id: item.product.id,
                    quantity: Math.round(item.average_quantity),
                    days_until_due: item.days_until_due,
                }),
            });

            // Remove from suggestions
            setItems(items.filter((i) => i.product.id !== item.product.id));

            // Show success feedback
            // You could add a toast notification here
        } catch (error) {
            console.error("Failed to add to cart:", error);
        } finally {
            setAdding(null);
        }
    };

    const handleSkip = async (item: ReorderItem) => {
        try {
            await fetch("/api/reorder/skip", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    product_id: item.product.id,
                    days_until_due: item.days_until_due,
                }),
            });

            // Remove from suggestions
            setItems(items.filter((i) => i.product.id !== item.product.id));
        } catch (error) {
            console.error("Failed to skip:", error);
        }
    };

    const handleNext = () => {
        setCurrentIndex((prev) => (prev + 1) % items.length);
    };

    const handlePrev = () => {
        setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
    };

    if (loading) {
        return (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-premium animate-pulse">
                <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-1/3 mb-4"></div>
                <div className="h-64 bg-slate-200 dark:bg-slate-700 rounded"></div>
            </div>
        );
    }

    if (items.length === 0) {
        return null; // Don't show if no suggestions
    }

    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-premium">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        Due for Reorder
                    </h2>
                </div>
                <span className="text-sm text-slate-600 dark:text-slate-400">
                    {items.length} {items.length === 1 ? "item" : "items"}
                </span>
            </div>

            {/* Carousel */}
            <div className="relative">
                {/* Navigation Buttons */}
                {items.length > 1 && (
                    <>
                        <button
                            onClick={handlePrev}
                            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-10 h-10 bg-white dark:bg-slate-700 rounded-full shadow-premium flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors"
                        >
                            <ChevronLeft className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                        </button>
                        <button
                            onClick={handleNext}
                            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-10 h-10 bg-white dark:bg-slate-700 rounded-full shadow-premium flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors"
                        >
                            <ChevronRight className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                        </button>
                    </>
                )}

                {/* Cards Container */}
                <div className="overflow-hidden">
                    <div
                        className="flex transition-transform duration-300 ease-out"
                        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
                    >
                        {items.map((item) => (
                            <ReorderCard
                                key={item.product.id}
                                item={item}
                                onAdd={() => handleAddToCart(item)}
                                onSkip={() => handleSkip(item)}
                                adding={adding === item.product.id}
                            />
                        ))}
                    </div>
                </div>

                {/* Dots Indicator */}
                {items.length > 1 && (
                    <div className="flex justify-center gap-2 mt-4">
                        {items.map((_, idx) => (
                            <button
                                key={idx}
                                onClick={() => setCurrentIndex(idx)}
                                className={`w-2 h-2 rounded-full transition-all ${idx === currentIndex
                                        ? "bg-primary-600 dark:bg-primary-400 w-6"
                                        : "bg-slate-300 dark:bg-slate-600"
                                    }`}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Swipe Hint */}
            <div className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
                👈 Swipe to skip • Swipe to add 👉
            </div>
        </div>
    );
}

// Individual Reorder Card Component
function ReorderCard({
    item,
    onAdd,
    onSkip,
    adding,
}: {
    item: ReorderItem;
    onAdd: () => void;
    onSkip: () => void;
    adding: boolean;
}) {
    const [swipeDirection, setSwipeDirection] = useState<"left" | "right" | null>(null);

    const handlers = useSwipeable({
        onSwipedLeft: () => {
            setSwipeDirection("left");
            setTimeout(() => onSkip(), 300);
        },
        onSwipedRight: () => {
            setSwipeDirection("right");
            setTimeout(() => onAdd(), 300);
        },
        onSwiping: (eventData) => {
            if (eventData.deltaX > 50) setSwipeDirection("right");
            else if (eventData.deltaX < -50) setSwipeDirection("left");
            else setSwipeDirection(null);
        },
        preventScrollOnSwipe: true,
        trackMouse: true,
    });

    const getDueBadge = () => {
        if (item.is_overdue) {
            return (
                <span className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full text-sm font-medium">
                    Overdue by {Math.abs(item.days_until_due)} days
                </span>
            );
        }
        if (item.days_until_due === 0) {
            return (
                <span className="px-3 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded-full text-sm font-medium">
                    Due today
                </span>
            );
        }
        return (
            <span className="px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-sm font-medium">
                Due in {item.days_until_due} {item.days_until_due === 1 ? "day" : "days"}
            </span>
        );
    };

    return (
        <div
            {...handlers}
            className={`min-w-full px-2 transition-all duration-300 ${swipeDirection === "left" ? "opacity-50 -translate-x-8" : ""
                } ${swipeDirection === "right" ? "opacity-50 translate-x-8" : ""}`}
        >
            <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-6 border-2 border-slate-200 dark:border-slate-700">
                <div className="flex gap-6">
                    {/* Product Image */}
                    <div className="relative w-32 h-32 flex-shrink-0 bg-white dark:bg-slate-800 rounded-lg overflow-hidden">
                        {item.product.image_url ? (
                            <Image
                                src={item.product.image_url}
                                alt={item.product.name}
                                fill
                                className="object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                                <ShoppingCart className="w-12 h-12" />
                            </div>
                        )}
                    </div>

                    {/* Product Info */}
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                            {item.product.name}
                        </h3>
                        <p className="text-2xl font-bold text-primary-600 dark:text-primary-400 mb-3">
                            £{item.product.price.toFixed(2)}
                        </p>

                        {/* Due Badge */}
                        <div className="mb-4">{getDueBadge()}</div>

                        {/* Stats */}
                        <div className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                            <p>Usually order: {Math.round(item.average_quantity)} units</p>
                            <p>Ordered {item.total_orders} times before</p>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3">
                            <button
                                onClick={onSkip}
                                className="flex-1 px-4 py-2 border-2 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2"
                            >
                                <X className="w-4 h-4" />
                                Skip
                            </button>
                            <button
                                onClick={onAdd}
                                disabled={adding}
                                className="flex-1 btn-primary flex items-center justify-center gap-2"
                            >
                                <ShoppingCart className="w-4 h-4" />
                                {adding ? "Adding..." : "Add to Cart"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
