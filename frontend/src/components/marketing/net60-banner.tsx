"use client";

import { CreditCard, Clock, TrendingUp, ArrowRight, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface Net60BannerProps {
    variant?: "hero" | "inline" | "compact";
    className?: string;
}

export function Net60Banner({ variant = "inline", className }: Net60BannerProps) {
    if (variant === "hero") {
        return (
            <section className={cn(
                "relative overflow-hidden bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 py-16",
                className
            )}>
                {/* Animated background pattern */}
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-0 left-0 w-full h-full bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC40Ij48cGF0aCBkPSJNMzYgMzRoLTJ2LTRoMnYtMmgtMnYtNGgydi0ySDI4djJoMnY0aC0ydjJoMnY0aC0ydjJoMTB2LTJ6Ii8+PC9nPjwvZz48L3N2Zz4=')] animate-pulse" />
                </div>

                <div className="container-width px-4 relative">
                    <div className="max-w-3xl mx-auto text-center text-white">
                        <div className="inline-flex items-center gap-2 bg-white/20 rounded-full px-4 py-2 mb-6">
                            <Zap className="h-4 w-4" />
                            <span className="text-sm font-semibold">UK EXCLUSIVE OFFER</span>
                        </div>

                        <h2 className="text-4xl md:text-5xl font-bold mb-4">
                            Net-60 Payment Terms
                        </h2>
                        <p className="text-xl text-emerald-100 mb-8">
                            Order today, pay in 60 days. Unlike Booker, we don't demand payment upfront.
                            <br />
                            <span className="font-semibold text-white">Stock your shelves now – pay after you've sold.</span>
                        </p>

                        <div className="flex flex-wrap justify-center gap-8 mb-8">
                            <div className="text-center">
                                <CreditCard className="h-8 w-8 mx-auto mb-2 text-emerald-200" />
                                <p className="text-sm text-emerald-100">Credit up to</p>
                                <p className="text-2xl font-bold">£50,000</p>
                            </div>
                            <div className="text-center">
                                <Clock className="h-8 w-8 mx-auto mb-2 text-emerald-200" />
                                <p className="text-sm text-emerald-100">Payment terms</p>
                                <p className="text-2xl font-bold">60 Days</p>
                            </div>
                            <div className="text-center">
                                <TrendingUp className="h-8 w-8 mx-auto mb-2 text-emerald-200" />
                                <p className="text-sm text-emerald-100">Interest rate</p>
                                <p className="text-2xl font-bold">0%</p>
                            </div>
                        </div>

                        <Link href="/auth/register">
                            <Button size="lg" className="bg-white text-emerald-600 hover:bg-emerald-50">
                                Apply for Credit Line
                                <ArrowRight className="ml-2 h-5 w-5" />
                            </Button>
                        </Link>
                    </div>
                </div>
            </section>
        );
    }

    if (variant === "compact") {
        return (
            <Link href="/dashboard/credit" className={cn(
                "flex items-center gap-4 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl hover:shadow-md transition-all group",
                className
            )}>
                <div className="w-12 h-12 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-sm">60</span>
                </div>
                <div className="flex-1">
                    <p className="font-semibold text-slate-900 dark:text-white">Net-60 Credit Available</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Order now, pay in 60 days – 0% interest</p>
                </div>
                <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
            </Link>
        );
    }

    // Default: inline variant
    return (
        <section className={cn(
            "bg-gradient-to-r from-emerald-50 via-white to-teal-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-y border-emerald-100 dark:border-slate-800 py-8",
            className
        )}>
            <div className="container-width px-4">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-6">
                        <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 items-center justify-center shadow-lg">
                            <span className="text-white font-bold text-xl">60</span>
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Net-60 Payment Terms</h3>
                                <span className="hidden sm:inline-block px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 uppercase">
                                    UK Exclusive
                                </span>
                            </div>
                            <p className="text-slate-600 dark:text-slate-400">
                                Unlike Booker, we give you <strong>60 days to pay</strong> – stock up without cash flow stress.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="hidden md:flex items-center gap-6 text-sm text-slate-600">
                            <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                                <CreditCard className="h-4 w-4 text-emerald-500" />
                                Up to £50k
                            </span>
                            <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                                <Clock className="h-4 w-4 text-emerald-500" />
                                0% Interest
                            </span>
                        </div>
                        <Link href="/auth/register">
                            <Button className="bg-emerald-600 hover:bg-emerald-700">
                                Get Credit Line
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
