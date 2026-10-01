"use client";

import { cn } from "@/lib/utils";
import { UserPlus, Search, ShoppingCart, Truck } from "lucide-react";

interface Step {
    number: number;
    icon: React.ElementType;
    title: string;
    description: string;
}

const defaultSteps: Step[] = [
    {
        number: 1,
        icon: UserPlus,
        title: "Create Your Account",
        description: "Sign up in 2 minutes with your business details. No credit card required.",
    },
    {
        number: 2,
        icon: Search,
        title: "Browse & Compare",
        description: "Explore verified vendors and compare prices across categories.",
    },
    {
        number: 3,
        icon: ShoppingCart,
        title: "Add to Order",
        description: "Build your order with volume discounts. Pay on invoice with NET-30 terms.",
    },
    {
        number: 4,
        icon: Truck,
        title: "Fast Delivery",
        description: "Receive your order next-day. Track everything from your dashboard.",
    },
];

interface HowItWorksProps {
    steps?: Step[];
    variant?: "horizontal" | "vertical";
    className?: string;
}

export function HowItWorks({
    steps = defaultSteps,
    variant = "horizontal",
    className,
}: HowItWorksProps) {
    if (variant === "vertical") {
        return (
            <div className={cn("relative", className)}>
                {/* Connecting line */}
                <div className="absolute left-6 top-12 bottom-12 w-0.5 bg-gradient-to-b from-primary-200 via-primary-400 to-primary-200" />

                <div className="space-y-8">
                    {steps.map((step, index) => (
                        <div
                            key={index}
                            className="relative flex gap-6 animate-fade-in-up opacity-0"
                            style={{ animationDelay: `${index * 150}ms`, animationFillMode: "forwards" }}
                        >
                            {/* Step circle */}
                            <div className="relative z-10 flex-shrink-0">
                                <div className="w-12 h-12 rounded-full bg-primary-600 text-white flex items-center justify-center font-bold text-lg shadow-lg shadow-primary-500/30">
                                    {step.number}
                                </div>
                            </div>

                            {/* Content */}
                            <div className="pt-1">
                                <h3 className="font-bold text-slate-900 mb-1">{step.title}</h3>
                                <p className="text-slate-600 text-sm leading-relaxed">{step.description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // Horizontal variant (default)
    return (
        <div className={cn("relative", className)}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 relative">
                {/* Connecting line (desktop only) */}
                <div className="hidden lg:block absolute top-12 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-primary-100 via-primary-300 to-primary-100" />

                {steps.map((step, index) => (
                    <div
                        key={index}
                        className="relative text-center animate-fade-in-up opacity-0"
                        style={{ animationDelay: `${index * 150}ms`, animationFillMode: "forwards" }}
                    >
                        {/* Step circle with icon */}
                        <div className="relative z-10 mx-auto mb-6">
                            <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center shadow-lg border-4 border-white">
                                <step.icon className="h-10 w-10 text-primary-600" />
                            </div>
                            {/* Step number badge */}
                            <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center font-bold text-sm shadow-md">
                                {step.number}
                            </div>
                        </div>

                        {/* Content */}
                        <h3 className="font-bold text-slate-900 mb-2">{step.title}</h3>
                        <p className="text-sm text-slate-600 leading-relaxed max-w-xs mx-auto">
                            {step.description}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
}
