"use client";

import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { PremiumFooter } from "@/components/layouts";
import {
    BenefitsGrid,
    HowItWorks,
    TrustBadges,
    AnimatedCounter,
} from "@/components/premium";
import { ArrowRight, CheckCircle2, Sparkles, Store, TrendingUp, Users, CreditCard, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function BecomeSellerPage() {
    return (
        <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
            <Navbar variant="default" />

            <main className="flex-1 pt-20">
                {/* Hero Section */}
                <section className="relative overflow-hidden bg-gradient-to-br from-primary-700 via-primary-600 to-primary-800 text-white">
                    {/* Background pattern */}
                    <div className="absolute inset-0 opacity-10">
                        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                            <defs>
                                <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                                    <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5" />
                                </pattern>
                            </defs>
                            <rect width="100" height="100" fill="url(#grid)" />
                        </svg>
                    </div>

                    <div className="container-width py-20 sm:py-28 relative">
                        <div className="max-w-3xl">
                            {/* Badge */}
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur border border-white/20 text-sm font-semibold mb-8">
                                <Sparkles className="h-4 w-4" />
                                <span>Join 50+ Vendors</span>
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            </div>

                            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] mb-6">
                                Reach Thousands of UK Businesses
                            </h1>

                            <p className="text-xl text-primary-100 max-w-2xl mb-8 leading-relaxed">
                                List your products on the UK's fastest-growing B2B buying platform.
                                Access buying groups, higher order volumes, and hassle-free payments.
                            </p>

                            <div className="flex flex-col sm:flex-row gap-4 mb-12">
                                <Link href="/auth/register?role=seller">
                                    <Button size="xl" className="bg-white text-primary-700 hover:bg-primary-50 font-bold px-8 shadow-xl hover:shadow-2xl hover:-translate-y-0.5 transition-all">
                                        Start Selling Free
                                        <ArrowRight className="ml-2 h-5 w-5" />
                                    </Button>
                                </Link>
                                <Link href="#how-it-works">
                                    <Button size="xl" variant="outline" className="border-white/30 text-white hover:bg-white/10 px-8">
                                        See How It Works
                                    </Button>
                                </Link>
                            </div>

                            {/* Stats */}
                            <div className="flex flex-wrap gap-8 pt-8 border-t border-white/20">
                                <div>
                                    <div className="text-3xl font-bold">
                                        <AnimatedCounter target={50} suffix="+" />
                                    </div>
                                    <p className="text-primary-200 text-sm">Vendors Joining</p>
                                </div>
                                <div>
                                    <div className="text-3xl font-bold">
                                        <AnimatedCounter target={1000} suffix="+" />
                                    </div>
                                    <p className="text-primary-200 text-sm">Products Listed</p>
                                </div>
                                <div>
                                    <div className="text-3xl font-bold">0%</div>
                                    <p className="text-primary-200 text-sm">Setup Fees</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Why Sell With Us */}
                <section className="container-width py-16 sm:py-20">
                    <div className="text-center mb-12">
                        <span className="inline-block px-3 py-1 bg-primary-50 text-primary-700 text-xs font-bold uppercase tracking-wider rounded-full mb-4">
                            Why Sell With Us
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4">
                            Grow Your B2B Sales
                        </h2>
                        <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                            Everything you need to reach more business customers and increase your wholesale revenue.
                        </p>
                    </div>
                    <BenefitsGrid variant="seller" columns={4} />
                </section>

                {/* How It Works */}
                <section id="how-it-works" className="bg-white dark:bg-slate-900 py-16 sm:py-20 border-y border-slate-100 dark:border-slate-800">
                    <div className="container-width">
                        <div className="text-center mb-12">
                            <span className="inline-block px-3 py-1 bg-accent-50 dark:bg-accent-900/30 text-accent-700 dark:text-accent-400 text-xs font-bold uppercase tracking-wider rounded-full mb-4">
                                Getting Started
                            </span>
                            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4">
                                List Your First Product in 5 Minutes
                            </h2>
                        </div>
                        <HowItWorks
                            variant="horizontal"
                            steps={[
                                { number: 1, icon: Store, title: "Create Account", description: "Sign up with your business details. Quick verification process." },
                                { number: 2, icon: CreditCard, title: "Add Payment Info", description: "Connect your bank account via Stripe for secure payouts." },
                                { number: 3, icon: BarChart3, title: "List Products", description: "Upload your catalog manually or via CSV. Set your pricing." },
                                { number: 4, icon: TrendingUp, title: "Start Selling", description: "Orders come in, we handle payments, you ship products." },
                            ]}
                        />
                    </div>
                </section>

                {/* Features Grid */}
                <section className="container-width py-16 sm:py-20">
                    <div className="grid md:grid-cols-2 gap-12 items-center">
                        <div>
                            <span className="inline-block px-3 py-1 bg-accent-50 dark:bg-accent-900/30 text-accent-700 dark:text-accent-400 text-xs font-bold uppercase tracking-wider rounded-full mb-4">
                                Platform Features
                            </span>
                            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
                                Everything You Need to Succeed
                            </h2>
                            <ul className="space-y-4">
                                {[
                                    "Access to buying groups with higher order volumes",
                                    "Secure payments - we handle all transactions",
                                    "Real-time order management dashboard",
                                    "Analytics and insights on your sales",
                                    "Support team to help you grow",
                                    "No monthly fees - pay only when you sell",
                                ].map((item, i) => (
                                    <li key={i} className="flex items-start gap-3">
                                        <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                                        <span className="text-slate-600 dark:text-slate-400">{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="bg-gradient-to-br from-primary-50 to-accent-50 dark:from-primary-900/30 dark:to-accent-900/30 rounded-3xl p-8 border border-primary-100 dark:border-primary-900/30">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-6">
                                <h3 className="font-bold text-slate-900 dark:text-white mb-4">Seller Dashboard Preview</h3>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                        <span className="text-sm text-slate-600 dark:text-slate-400">Today's Orders</span>
                                        <span className="font-bold text-slate-900 dark:text-white">12</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                        <span className="text-sm text-slate-600 dark:text-slate-400">Revenue MTD</span>
                                        <span className="font-bold text-emerald-600 dark:text-emerald-400">£4,523</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                        <span className="text-sm text-slate-600 dark:text-slate-400">Active Products</span>
                                        <span className="font-bold text-slate-900 dark:text-white">48</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Trust */}
                <section className="bg-slate-50 dark:bg-slate-950 py-16">
                    <div className="container-width">
                        <TrustBadges variant="inline" />
                    </div>
                </section>

                {/* Final CTA */}
                <section className="bg-gradient-to-r from-primary-700 to-primary-600 py-16 sm:py-20">
                    <div className="container-width text-center text-white">
                        <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                            Ready to Grow Your Business?
                        </h2>
                        <p className="text-primary-100 text-lg max-w-2xl mx-auto mb-8">
                            Join our growing network of UK vendors. No setup fees, no monthly costs.
                        </p>
                        <Link href="/auth/register?role=seller">
                            <Button size="xl" className="bg-white text-primary-700 hover:bg-primary-50 font-bold px-10 shadow-xl hover:shadow-2xl hover:-translate-y-0.5 transition-all">
                                Start Selling Today
                                <ArrowRight className="ml-2 h-5 w-5" />
                            </Button>
                        </Link>
                    </div>
                </section>
            </main>

            <PremiumFooter />
        </div>
    );
}
