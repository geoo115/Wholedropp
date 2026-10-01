"use client";

import Link from "next/link";
import Image from "next/image";
import { Navbar } from "@/components/layout/navbar";
import { PremiumFooter } from "@/components/layouts";
import {
    BenefitsGrid,
    HowItWorks,
    TrustBadges,
    AnimatedCounter,
} from "@/components/premium";
import { ArrowRight, CheckCircle2, Sparkles, ShoppingBag, Percent, Users, CreditCard, Truck, Clock, Shield, Zap, TrendingUp, Store, BadgeCheck, Gift, Star, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function JoinBuyerPage() {
    return (
        <div className="flex min-h-screen flex-col bg-slate-50">
            <Navbar variant="default" />

            <main className="flex-1 pt-20">
                {/* Hero Section - Enhanced */}
                <section className="relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-accent-700 text-white min-h-[600px]">
                    {/* Animated Background Elements */}
                    <div className="absolute inset-0 overflow-hidden">
                        {/* Gradient Orbs */}
                        <div className="absolute -top-40 -right-40 w-96 h-96 bg-accent-400/30 rounded-full blur-3xl animate-pulse" />
                        <div className="absolute top-1/2 -left-20 w-72 h-72 bg-primary-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
                        <div className="absolute bottom-10 right-1/4 w-64 h-64 bg-emerald-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "2s" }} />

                        {/* Grid Pattern */}
                        <div className="absolute inset-0 opacity-5">
                            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                                <defs>
                                    <pattern id="grid" width="8" height="8" patternUnits="userSpaceOnUse">
                                        <path d="M 8 0 L 0 0 0 8" fill="none" stroke="white" strokeWidth="0.5" />
                                    </pattern>
                                </defs>
                                <rect width="100" height="100" fill="url(#grid)" />
                            </svg>
                        </div>
                    </div>

                    <div className="container-width py-20 sm:py-28 relative">
                        <div className="grid lg:grid-cols-2 gap-12 items-center">
                            {/* Left Content */}
                            <div className="animate-fade-in">
                                {/* Badge */}
                                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-lg border border-white/20 text-sm font-semibold mb-8 shadow-lg">
                                    <Sparkles className="h-4 w-4 text-amber-300" />
                                    <span>For UK Small Shops & Retailers</span>
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                </div>

                                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] mb-6">
                                    Save <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-400">30%</span> on Your Wholesale Orders
                                </h1>

                                <p className="text-xl text-primary-100 max-w-xl mb-8 leading-relaxed">
                                    Join buying groups with other UK businesses to unlock bulk prices.
                                    No minimum order stress. NET30 payment terms. Free delivery over £100.
                                </p>

                                {/* Feature Pills */}
                                <div className="flex flex-wrap gap-3 mb-8">
                                    {[
                                        { icon: Zap, text: "Instant Savings" },
                                        { icon: Shield, text: "Verified Suppliers" },
                                        { icon: Truck, text: "Next-Day Delivery" },
                                    ].map((item, i) => (
                                        <div key={i} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur text-sm font-medium">
                                            <item.icon className="h-4 w-4 text-emerald-300" />
                                            <span>{item.text}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="flex flex-col sm:flex-row gap-4 mb-12">
                                    <Link href="/auth/register?role=buyer">
                                        <Button size="xl" className="bg-white text-primary-700 hover:bg-primary-50 font-bold px-8 shadow-2xl hover:shadow-white/25 hover:-translate-y-1 transition-all duration-300 group">
                                            Join Free Today
                                            <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                                        </Button>
                                    </Link>
                                    <Link href="#how-it-works">
                                        <Button size="xl" variant="outline" className="border-white/30 text-white hover:bg-white/10 px-8 backdrop-blur">
                                            See How It Works
                                        </Button>
                                    </Link>
                                </div>

                                {/* Stats - Enhanced */}
                                <div className="flex flex-wrap gap-8 pt-8 border-t border-white/20">
                                    <div className="group">
                                        <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-400">
                                            <AnimatedCounter target={30} suffix="%" />
                                        </div>
                                        <p className="text-primary-200 text-sm font-medium">Avg Savings</p>
                                    </div>
                                    <div className="group">
                                        <div className="text-4xl font-black">
                                            <AnimatedCounter target={1000} suffix="+" />
                                        </div>
                                        <p className="text-primary-200 text-sm font-medium">Products</p>
                                    </div>
                                    <div className="group">
                                        <div className="text-4xl font-black">50+</div>
                                        <p className="text-primary-200 text-sm font-medium">UK Suppliers</p>
                                    </div>
                                    <div className="group">
                                        <div className="text-4xl font-black text-emerald-400">NET30</div>
                                        <p className="text-primary-200 text-sm font-medium">Payment Terms</p>
                                    </div>
                                </div>
                            </div>

                            {/* Right - Floating Cards */}
                            <div className="hidden lg:block relative h-[500px]">
                                {/* Main Product Card */}
                                <div className="absolute top-8 left-8 bg-white rounded-2xl shadow-2xl p-5 w-72 transform rotate-3 hover:rotate-0 transition-transform duration-500 animate-float">
                                    <div className="aspect-square bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl mb-4 flex items-center justify-center">
                                        <ShoppingBag className="h-20 w-20 text-primary-600" />
                                    </div>
                                    <p className="font-bold text-slate-900">Premium Coffee Beans 1kg</p>
                                    <div className="flex items-center gap-2 mt-2">
                                        <span className="text-slate-400 line-through text-sm">£24.99</span>
                                        <span className="text-emerald-600 font-bold text-lg">£15.99</span>
                                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full">-36%</span>
                                    </div>
                                </div>

                                {/* Savings Badge */}
                                <div className="absolute top-4 right-12 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-2xl shadow-xl p-4 w-48 transform -rotate-6 hover:rotate-0 transition-transform duration-500 animate-float" style={{ animationDelay: "0.5s" }}>
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                                            <TrendingUp className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <p className="text-emerald-100 text-xs">This Month</p>
                                            <p className="font-bold text-xl">£847 Saved</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Buying Group Card */}
                                <div className="absolute bottom-20 left-4 bg-white rounded-2xl shadow-2xl p-4 w-64 transform -rotate-3 hover:rotate-0 transition-transform duration-500 animate-float" style={{ animationDelay: "1s" }}>
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="flex -space-x-2">
                                            {["JM", "SK", "LP", "+8"].map((initials, i) => (
                                                <div key={i} className={`w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-xs font-bold ${i === 3 ? "bg-primary-100 text-primary-700" : "bg-gradient-to-br from-primary-500 to-accent-500 text-white"}`}>
                                                    {initials}
                                                </div>
                                            ))}
                                        </div>
                                        <span className="text-xs text-slate-500">Active Group</span>
                                    </div>
                                    <div className="mb-2">
                                        <div className="flex justify-between text-xs mb-1">
                                            <span className="text-slate-600">Progress</span>
                                            <span className="font-bold text-primary-600">78%</span>
                                        </div>
                                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full" style={{ width: "78%" }} />
                                        </div>
                                    </div>
                                    <p className="text-xs text-slate-500">3 more shops needed for bulk discount!</p>
                                </div>

                                {/* Notification Toast */}
                                <div className="absolute bottom-4 right-8 bg-white rounded-xl shadow-xl p-3 flex items-center gap-3 w-60 animate-float" style={{ animationDelay: "1.5s" }}>
                                    <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-slate-900 text-sm">Order Delivered!</p>
                                        <p className="text-xs text-slate-500">Just now • Free delivery</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Logos / Social Proof Bar */}
                <section className="bg-white border-b border-slate-100 py-8">
                    <div className="container-width">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                            <p className="text-slate-500 text-sm font-medium">Trusted by 500+ UK independent shops</p>
                            <div className="flex items-center gap-8">
                                {["Verified Suppliers", "GDPR Compliant", "UK Based Support"].map((item, i) => (
                                    <div key={i} className="flex items-center gap-2 text-sm text-slate-600">
                                        <BadgeCheck className="h-5 w-5 text-primary-600" />
                                        <span className="hidden sm:inline">{item}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Pain Points Section - Enhanced */}
                <section className="container-width py-20 sm:py-24">
                    <div className="text-center mb-16">
                        <span className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-accent-50 to-primary-50 text-accent-700 text-sm font-bold uppercase tracking-wider rounded-full mb-6">
                            <Sparkles className="h-4 w-4" />
                            Sound Familiar?
                        </span>
                        <h2 className="text-4xl sm:text-5xl font-black text-slate-900 mb-4">
                            Running a Small Shop is <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-accent-600">Tough</span>
                        </h2>
                        <p className="text-slate-600 max-w-2xl mx-auto text-lg">
                            We built Wholedropp to solve the biggest challenges small retailers face every day.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {[
                            {
                                problem: "Minimum orders too high",
                                solution: "Join buying groups to meet minimums together",
                                icon: Users,
                                gradient: "from-purple-500 to-indigo-600",
                                lightBg: "bg-purple-50",
                                lightText: "text-purple-600"
                            },
                            {
                                problem: "Cash flow is tight",
                                solution: "NET30 payment terms on all orders",
                                icon: CreditCard,
                                gradient: "from-blue-500 to-cyan-600",
                                lightBg: "bg-blue-50",
                                lightText: "text-blue-600"
                            },
                            {
                                problem: "Delivery costs eat profits",
                                solution: "Free delivery on orders over £100",
                                icon: Truck,
                                gradient: "from-emerald-500 to-teal-600",
                                lightBg: "bg-emerald-50",
                                lightText: "text-emerald-600"
                            }
                        ].map((item, i) => (
                            <div
                                key={i}
                                className="group bg-white rounded-3xl p-8 border border-slate-200 shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 relative overflow-hidden"
                            >
                                {/* Hover gradient overlay */}
                                <div className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-500`} />

                                <div className={`w-16 h-16 ${item.lightBg} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                                    <item.icon className={`h-8 w-8 ${item.lightText}`} />
                                </div>
                                <p className="text-slate-400 text-sm mb-2 line-through decoration-2">{item.problem}</p>
                                <p className="text-slate-900 font-bold text-xl leading-tight">{item.solution}</p>

                                {/* Arrow indicator */}
                                <div className="absolute bottom-6 right-6 w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0">
                                    <ChevronRight className={`h-5 w-5 ${item.lightText}`} />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* How It Works - Enhanced */}
                <section id="how-it-works" className="bg-gradient-to-b from-white via-slate-50 to-white py-20 sm:py-24 border-y border-slate-100">
                    <div className="container-width">
                        <div className="text-center mb-16">
                            <span className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-primary-50 to-accent-50 text-primary-700 text-sm font-bold uppercase tracking-wider rounded-full mb-6">
                                <Zap className="h-4 w-4" />
                                Simple Process
                            </span>
                            <h2 className="text-4xl sm:text-5xl font-black text-slate-900 mb-4">
                                Start Saving in <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-accent-600">5 Minutes</span>
                            </h2>
                        </div>
                        <HowItWorks
                            variant="horizontal"
                            steps={[
                                { number: 1, icon: ShoppingBag, title: "Create Free Account", description: "Sign up with your business details. Quick verification." },
                                { number: 2, icon: Users, title: "Browse & Join Groups", description: "Find products you need. Join existing buying groups." },
                                { number: 3, icon: Percent, title: "Unlock Bulk Prices", description: "When the group reaches minimum, everyone saves." },
                                { number: 4, icon: Truck, title: "Get Fast Delivery", description: "Products delivered next-day. Pay in 30 days." },
                            ]}
                        />
                    </div>
                </section>

                {/* Benefits - Enhanced */}
                <section className="container-width py-20 sm:py-24">
                    <div className="text-center mb-16">
                        <span className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-accent-50 to-primary-50 text-accent-700 text-sm font-bold uppercase tracking-wider rounded-full mb-6">
                            <Store className="h-4 w-4" />
                            Why Small Shops Love Us
                        </span>
                        <h2 className="text-4xl sm:text-5xl font-black text-slate-900 mb-4">
                            Built for Businesses <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-accent-600">Like Yours</span>
                        </h2>
                    </div>
                    <BenefitsGrid variant="buyer" columns={4} />
                </section>

                {/* Testimonial - Enhanced */}
                <section className="bg-gradient-to-br from-slate-100 via-slate-50 to-slate-100 py-20 sm:py-24 relative overflow-hidden">
                    {/* Decorative elements */}
                    <div className="absolute top-10 left-10 w-20 h-20 bg-primary-200/50 rounded-full blur-2xl" />
                    <div className="absolute bottom-10 right-10 w-32 h-32 bg-accent-200/50 rounded-full blur-2xl" />

                    <div className="container-width relative">
                        <div className="max-w-4xl mx-auto">
                            <div className="bg-white rounded-3xl shadow-2xl p-10 sm:p-14 relative">
                                {/* Quote mark */}
                                <div className="absolute -top-6 left-10 w-12 h-12 bg-gradient-to-br from-primary-500 to-accent-500 rounded-2xl flex items-center justify-center shadow-lg">
                                    <span className="text-white text-3xl font-serif">"</span>
                                </div>

                                <div className="text-center">
                                    <div className="inline-flex items-center gap-1 text-amber-400 mb-8">
                                        {[1, 2, 3, 4, 5].map(i => (
                                            <Star key={i} className="w-7 h-7 fill-current" />
                                        ))}
                                    </div>
                                    <blockquote className="text-2xl sm:text-3xl font-medium text-slate-900 mb-8 leading-relaxed">
                                        "We used to struggle meeting minimum orders. With Wholedropp, we join buying groups
                                        and save <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-accent-600 font-bold">25-30%</span> on our stock. The NET30 terms are a <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-accent-600 font-bold">game-changer</span> for cash flow."
                                    </blockquote>
                                    <div className="flex items-center justify-center gap-4">
                                        <div className="w-14 h-14 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg">
                                            JM
                                        </div>
                                        <div className="text-left">
                                            <p className="font-bold text-slate-900 text-lg">James Mitchell</p>
                                            <p className="text-slate-500">Owner, Corner Shop Express • Manchester</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Trust */}
                <section className="bg-white py-16">
                    <div className="container-width">
                        <TrustBadges variant="inline" />
                    </div>
                </section>

                {/* Final CTA - Enhanced */}
                <section className="relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-accent-700 py-20 sm:py-28">
                    {/* Animated background */}
                    <div className="absolute inset-0 overflow-hidden">
                        <div className="absolute -top-20 -right-20 w-80 h-80 bg-white/10 rounded-full blur-3xl" />
                        <div className="absolute bottom-0 left-1/4 w-64 h-64 bg-accent-400/20 rounded-full blur-3xl" />
                    </div>

                    <div className="container-width text-center text-white relative">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur border border-white/20 text-sm font-semibold mb-8">
                            <Gift className="h-4 w-4 text-amber-300" />
                            <span>No Fees • No Commitments • Join Free</span>
                        </div>

                        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black mb-6">
                            Ready to Cut Your Costs?
                        </h2>
                        <p className="text-primary-100 text-xl max-w-2xl mx-auto mb-10">
                            Join thousands of UK small shops saving money every month. Start your free account in under 2 minutes.
                        </p>
                        <Link href="/auth/register?role=buyer">
                            <Button size="xl" className="bg-white text-primary-700 hover:bg-primary-50 font-bold px-12 py-6 text-lg shadow-2xl hover:shadow-white/25 hover:-translate-y-1 transition-all duration-300 group">
                                Start Saving Today
                                <ArrowRight className="ml-3 h-6 w-6 group-hover:translate-x-1 transition-transform" />
                            </Button>
                        </Link>

                        <p className="text-primary-200 text-sm mt-6">
                            ✓ Free to join  ✓ No credit card required  ✓ Cancel anytime
                        </p>
                    </div>
                </section>
            </main>

            <PremiumFooter />

            {/* Global animation styles */}
            <style jsx global>{`
                @keyframes float {
                    0%, 100% { transform: translateY(0) rotate(var(--rotate, 0deg)); }
                    50% { transform: translateY(-10px) rotate(var(--rotate, 0deg)); }
                }
                .animate-float {
                    animation: float 4s ease-in-out infinite;
                }
            `}</style>
        </div>
    );
}
