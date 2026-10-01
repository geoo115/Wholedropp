"use client";

import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps {
    children: ReactNode;
    className?: string;
    variant?: "light" | "dark" | "gradient";
    hover?: boolean;
    glow?: boolean;
}

export function GlassCard({
    children,
    className,
    variant = "light",
    hover = true,
    glow = false,
}: GlassCardProps) {
    return (
        <div
            className={cn(
                "relative rounded-2xl overflow-hidden transition-all duration-300",
                // Base glass effect
                "backdrop-blur-xl border",
                // Variant styles
                variant === "light" && "bg-white/80 border-white/50 shadow-premium",
                variant === "dark" && "bg-slate-900/80 border-white/10 text-white",
                variant === "gradient" &&
                "bg-gradient-to-br from-primary-500/10 to-accent-500/10 border-primary-200/50",
                // Hover effect
                hover && "hover:-translate-y-1 hover:shadow-premium-lg",
                // Glow effect
                glow && "hover:shadow-glow-primary",
                className
            )}
        >
            {/* Inner shine effect */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent pointer-events-none" />

            {/* Content */}
            <div className="relative z-10">{children}</div>
        </div>
    );
}
