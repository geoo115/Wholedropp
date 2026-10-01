"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Mail, Building2, Sparkles, Shield, Truck, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CTASectionProps {
    className?: string;
    variant?: "default" | "email" | "split";
}

const benefits = [
    "No platform fees - ever",
    "Net 30 payment terms available",
    "Verified UK vendors only",
    "Next-day delivery on most items",
];

export function CTASection({ className, variant = "default" }: CTASectionProps) {
    const [email, setEmail] = useState("");
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1000));

        setIsSubmitted(true);
        setIsLoading(false);
    };

    if (variant === "email") {
        return (
            <section className={cn("py-20", className)}>
                <div className="container-width">
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-700 p-8 sm:p-12 lg:p-16">
                        {/* Background decorations */}
                        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
                        <div className="absolute bottom-0 left-0 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl" />

                        {/* Grid pattern */}
                        <div
                            className="absolute inset-0 opacity-5"
                            style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23fff' fill-opacity='1' fill-rule='evenodd'%3E%3Cpath d='M0 40L40 0H20L0 20M40 40V20L20 40'/%3E%3C/g%3E%3C/svg%3E")`,
                            }}
                        />

                        <div className="relative z-10 max-w-2xl mx-auto text-center text-white">
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-sm font-medium mb-6">
                                <Sparkles className="h-4 w-4 text-amber-400" />
                                Pre-Launch Access Available
                            </div>

                            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-4">
                                Get Early Access
                            </h2>
                            <p className="text-lg text-primary-100 mb-8 max-w-xl mx-auto">
                                Be the first to know when we launch. Early members get exclusive deals and priority vendor access.
                            </p>

                            {/* Email form */}
                            {isSubmitted ? (
                                <div className="flex items-center justify-center gap-3 p-6 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20">
                                    <div className="w-12 h-12 rounded-full bg-emerald-500 flex items-center justify-center">
                                        <Check className="h-6 w-6 text-white" />
                                    </div>
                                    <div className="text-left">
                                        <p className="font-semibold">You&apos;re on the list!</p>
                                        <p className="text-sm text-primary-100">We&apos;ll notify you when we launch.</p>
                                    </div>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
                                    <div className="relative flex-1">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="Enter your business email"
                                            className="w-full h-14 pl-12 pr-4 rounded-xl bg-white text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-white/30"
                                            required
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        disabled={isLoading}
                                        className="h-14 px-8 bg-slate-900 text-white hover:bg-slate-800 rounded-xl font-bold shadow-lg whitespace-nowrap"
                                    >
                                        {isLoading ? (
                                            <span className="flex items-center gap-2">
                                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                Joining...
                                            </span>
                                        ) : (
                                            <>
                                                Get Early Access
                                                <ArrowRight className="ml-2 h-5 w-5" />
                                            </>
                                        )}
                                    </Button>
                                </form>
                            )}

                            <p className="text-xs text-primary-200 mt-4">
                                No spam, ever. Unsubscribe anytime.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    if (variant === "split") {
        return (
            <section className={cn("py-20 bg-slate-900", className)}>
                <div className="container-width">
                    <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
                        {/* Left - Content */}
                        <div className="text-white">
                            <span className="inline-block px-4 py-1.5 bg-primary-500/20 text-primary-300 text-xs font-bold uppercase tracking-widest rounded-full mb-6">
                                Join the Movement
                            </span>
                            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-6 leading-tight">
                                Ready to Transform Your Procurement?
                            </h2>
                            <p className="text-lg text-slate-400 mb-8">
                                Join hundreds of UK businesses saving thousands on wholesale supplies through group buying power.
                            </p>

                            {/* Benefits */}
                            <ul className="space-y-4 mb-8">
                                {benefits.map((benefit, idx) => (
                                    <li key={idx} className="flex items-center gap-3">
                                        <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                                        </div>
                                        <span className="text-slate-300">{benefit}</span>
                                    </li>
                                ))}
                            </ul>

                            {/* Trust badges */}
                            <div className="flex flex-wrap items-center gap-4 pt-6 border-t border-slate-800">
                                <div className="flex items-center gap-2 text-sm text-slate-400">
                                    <Shield className="h-4 w-4 text-emerald-400" />
                                    <span>Verified Vendors</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-slate-400">
                                    <Truck className="h-4 w-4 text-blue-400" />
                                    <span>Next-Day Delivery</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-slate-400">
                                    <CreditCard className="h-4 w-4 text-purple-400" />
                                    <span>Net 30 Terms</span>
                                </div>
                            </div>
                        </div>

                        {/* Right - CTA Card */}
                        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl">
                            <h3 className="text-2xl font-bold text-slate-900 mb-2">
                                Start Saving Today
                            </h3>
                            <p className="text-slate-600 mb-8">
                                Create your free account in under 2 minutes.
                            </p>

                            <div className="space-y-4">
                                <Link href="/join-buyer" className="block">
                                    <Button className="w-full h-14 btn-premium text-base shine-effect justify-between">
                                        <span className="flex items-center gap-2">
                                            <Building2 className="h-5 w-5" />
                                            Join as a Business
                                        </span>
                                        <ArrowRight className="h-5 w-5" />
                                    </Button>
                                </Link>

                                <Link href="/become-seller" className="block">
                                    <Button variant="outline" className="w-full h-14 text-base justify-between border-2">
                                        <span>Become a Vendor</span>
                                        <ArrowRight className="h-5 w-5" />
                                    </Button>
                                </Link>
                            </div>

                            <p className="text-center text-sm text-slate-500 mt-6">
                                Already have an account?{" "}
                                <Link href="/auth/login" className="text-primary-600 font-semibold hover:underline">
                                    Log in
                                </Link>
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    // Default variant
    return (
        <section className={cn("py-20", className)}>
            <div className="container-width">
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary-700 to-primary-600 p-8 sm:p-12 lg:p-16 text-center text-white">
                    {/* Background decorations */}
                    <div className="absolute top-0 left-1/4 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
                    <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl" />

                    <div className="relative z-10">
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-4">
                            Ready to Start Saving?
                        </h2>
                        <p className="text-lg text-primary-100 max-w-2xl mx-auto mb-8">
                            Join our growing community of UK businesses. Free to sign up, no commitments.
                        </p>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
                            <Link href="/join-buyer">
                                <Button
                                    size="xl"
                                    className="h-14 px-8 bg-white text-primary-700 font-bold rounded-xl hover:bg-primary-50 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                                >
                                    <Building2 className="mr-2 h-5 w-5" />
                                    Create Free Account
                                </Button>
                            </Link>
                            <Link href="/become-seller">
                                <Button
                                    variant="outline"
                                    size="xl"
                                    className="h-14 px-8 border-2 border-white/30 text-white font-semibold rounded-xl hover:bg-white/10 transition-all"
                                >
                                    Become a Seller
                                </Button>
                            </Link>
                        </div>

                        {/* Trust indicators */}
                        <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-primary-200">
                            <span>No credit card required</span>
                            <span className="w-1 h-1 rounded-full bg-primary-300" />
                            <span>Free forever for buyers</span>
                            <span className="w-1 h-1 rounded-full bg-primary-300" />
                            <span>Cancel anytime</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
