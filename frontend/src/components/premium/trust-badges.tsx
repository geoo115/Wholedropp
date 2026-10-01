"use client";

import { Shield, Truck, CreditCard, CheckCircle2, Building2, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

interface TrustBadge {
    icon: React.ElementType;
    label: string;
    description?: string;
}

const defaultBadges: TrustBadge[] = [
    { icon: Shield, label: "Verified UK Vendors", description: "All suppliers vetted" },
    { icon: Lock, label: "Secure Checkout", description: "256-bit SSL encryption" },
    { icon: Truck, label: "Fast Delivery", description: "Next-day available" },
    { icon: CreditCard, label: "Flexible Payment", description: "NET-30 terms" },
];

interface TrustBadgesProps {
    badges?: TrustBadge[];
    variant?: "inline" | "grid" | "compact";
    className?: string;
}

export function TrustBadges({
    badges = defaultBadges,
    variant = "inline",
    className,
}: TrustBadgesProps) {
    if (variant === "compact") {
        return (
            <div className={cn("flex items-center gap-4 flex-wrap", className)}>
                {badges.map((badge, index) => (
                    <div
                        key={index}
                        className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-sm"
                    >
                        <badge.icon className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                        <span className="font-medium">{badge.label}</span>
                    </div>
                ))}
            </div>
        );
    }

    if (variant === "grid") {
        return (
            <div className={cn("grid grid-cols-2 md:grid-cols-4 gap-4", className)}>
                {badges.map((badge, index) => (
                    <div
                        key={index}
                        className="flex flex-col items-center text-center p-4 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 hover:shadow-md transition-all duration-200 group"
                    >
                        <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900/50 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                            <badge.icon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                        </div>
                        <span className="font-semibold text-slate-900 dark:text-white text-sm mb-1">
                            {badge.label}
                        </span>
                        {badge.description && (
                            <span className="text-xs text-slate-500 dark:text-slate-400">{badge.description}</span>
                        )}
                    </div>
                ))}
            </div>
        );
    }

    // Inline variant (default)
    return (
        <div
            className={cn(
                "flex items-center justify-center gap-6 py-4 px-6 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800",
                className
            )}
        >
            {badges.map((badge, index) => (
                <div key={index} className="flex items-center gap-2 text-sm">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center flex-shrink-0">
                        <badge.icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <span className="font-medium text-slate-700 dark:text-slate-300 hidden sm:block">
                        {badge.label}
                    </span>
                </div>
            ))}
        </div>
    );
}

// Pre-launch specific trust bar for homepage
export function PreLaunchTrustBar({ className }: { className?: string }) {
    return (
        <div
            className={cn(
                "flex items-center justify-center gap-2 sm:gap-6 py-3 px-4 bg-gradient-to-r from-primary-50 via-white to-accent-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-y border-slate-100 dark:border-slate-800",
                className
            )}
        >
            <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold text-slate-700 dark:text-slate-300">50+ Vendors Joining</span>
            </div>
            <div className="hidden sm:block w-px h-4 bg-slate-200 dark:bg-slate-700" />
            <div className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                <Building2 className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                <span>UK Businesses Only</span>
            </div>
            <div className="hidden md:block w-px h-4 bg-slate-200 dark:bg-slate-700" />
            <div className="hidden md:flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Launching Soon</span>
            </div>
        </div>
    );
}
