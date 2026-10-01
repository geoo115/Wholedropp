"use client";

import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
    Users,
    Shield,
    CreditCard,
    Truck,
    TrendingUp,
    Clock,
    type LucideIcon,
} from "lucide-react";

interface Benefit {
    icon: LucideIcon;
    title: string;
    description: string;
    highlight?: string;
}

const defaultBuyerBenefits: Benefit[] = [
    {
        icon: Users,
        title: "Group Buying Power",
        description: "Join forces with other businesses to unlock wholesale prices",
        highlight: "Save up to 30%",
    },
    {
        icon: Shield,
        title: "Verified Vendors",
        description: "All suppliers are verified UK businesses you can trust",
        highlight: "100% Vetted",
    },
    {
        icon: CreditCard,
        title: "Flexible Payment",
        description: "Pay on invoice with NET-30 terms for qualified businesses",
        highlight: "NET-30 Available",
    },
    {
        icon: Truck,
        title: "Fast Delivery",
        description: "Next-day delivery available on thousands of products",
        highlight: "UK Coverage",
    },
];

const defaultSellerBenefits: Benefit[] = [
    {
        icon: Users,
        title: "Access Buying Groups",
        description: "Reach businesses who buy together for larger order volumes",
        highlight: "Higher Volume",
    },
    {
        icon: TrendingUp,
        title: "Grow Your Sales",
        description: "Connect with thousands of UK businesses looking for suppliers",
        highlight: "New Customers",
    },
    {
        icon: CreditCard,
        title: "Simple Payments",
        description: "We handle payments - you get paid fast with no hassle",
        highlight: "Secure Payouts",
    },
    {
        icon: Clock,
        title: "Easy Setup",
        description: "List your first product in minutes with our simple tools",
        highlight: "5 Min Setup",
    },
];

interface BenefitsGridProps {
    benefits?: Benefit[];
    variant?: "buyer" | "seller";
    columns?: 2 | 3 | 4;
    className?: string;
}

export function BenefitsGrid({
    benefits,
    variant = "buyer",
    columns = 4,
    className,
}: BenefitsGridProps) {
    const items = benefits || (variant === "seller" ? defaultSellerBenefits : defaultBuyerBenefits);

    return (
        <div
            className={cn(
                "grid gap-6",
                columns === 2 && "grid-cols-1 sm:grid-cols-2",
                columns === 3 && "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
                columns === 4 && "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
                className
            )}
        >
            {items.map((benefit, index) => (
                <div
                    key={index}
                    className={cn(
                        "group relative p-6 rounded-2xl bg-white border border-slate-100",
                        "hover:-translate-y-1 hover:shadow-lg hover:border-primary-100",
                        "transition-all duration-300 ease-out",
                        // Stagger animation
                        "animate-fade-in-up opacity-0",
                    )}
                    style={{ animationDelay: `${index * 100}ms`, animationFillMode: "forwards" }}
                >
                    {/* Highlight badge */}
                    {benefit.highlight && (
                        <span className="absolute -top-2 -right-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-primary-600 text-white rounded-full shadow-md">
                            {benefit.highlight}
                        </span>
                    )}

                    {/* Icon */}
                    <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center mb-4 group-hover:bg-primary-100 group-hover:scale-110 transition-all duration-300">
                        <benefit.icon className="h-6 w-6 text-primary-600" />
                    </div>

                    {/* Content */}
                    <h3 className="font-bold text-slate-900 mb-2">{benefit.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{benefit.description}</p>
                </div>
            ))}
        </div>
    );
}

// Compact version for footer or smaller spaces
export function BenefitsCompact({
    benefits,
    className,
}: {
    benefits?: Benefit[];
    className?: string;
}) {
    const items = benefits || defaultBuyerBenefits.slice(0, 4);

    return (
        <div className={cn("flex flex-wrap items-center justify-center gap-8", className)}>
            {items.map((benefit, index) => (
                <div key={index} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                        <benefit.icon className="h-5 w-5 text-primary-600" />
                    </div>
                    <div>
                        <p className="font-semibold text-slate-900 text-sm">{benefit.title}</p>
                        {benefit.highlight && (
                            <p className="text-xs text-primary-600 font-medium">{benefit.highlight}</p>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}
