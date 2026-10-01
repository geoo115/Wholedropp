"use client";

import { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Search,
    ShoppingCart,
    CreditCard,
    Truck,
    CheckCircle2,
    ArrowRight,
    Store,
    Users,
    TrendingUp,
    ShieldCheck,
    PlayCircle
} from "lucide-react";

export default function HowItWorksPage() {
    const [activeTab, setActiveTab] = useState<'buyer' | 'seller'>('buyer');

    return (
        <div className="min-h-screen bg-white dark:bg-slate-950 flex flex-col font-sans">
            <Navbar />

            <main className="flex-1">
                {/* Hero Section */}
                <section className="relative pt-24 pb-20 overflow-hidden bg-slate-900 text-white">
                    <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10"></div>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary-500/20 rounded-full blur-[120px]" />

                    <div className="container-width relative z-10 text-center">
                        <Badge variant="outline" className="mb-6 border-white/20 text-white bg-white/10 backdrop-blur-md">
                            Simple • Transparent • Efficient
                        </Badge>
                        <h1 className="text-4xl md:text-6xl font-bold font-display mb-6 tracking-tight">
                            Wholesale made <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-emerald-400">effortless</span>.
                        </h1>
                        <p className="text-xl text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">
                            Whether you're buying for your shop or selling in bulk, Wholedropp streamlines the entire process so you can focus on growth.
                        </p>

                        <div className="flex justify-center gap-4">
                            <button
                                onClick={() => setActiveTab('buyer')}
                                className={`px-8 py-3 rounded-full text-lg font-bold transition-all ${activeTab === 'buyer'
                                    ? 'bg-white text-slate-900 shadow-xl scale-105'
                                    : 'bg-transparent text-white border border-white/20 hover:bg-white/10'
                                    }`}
                            >
                                For Buyers
                            </button>
                            <button
                                onClick={() => setActiveTab('seller')}
                                className={`px-8 py-3 rounded-full text-lg font-bold transition-all ${activeTab === 'seller'
                                    ? 'bg-white text-slate-900 shadow-xl scale-105'
                                    : 'bg-transparent text-white border border-white/20 hover:bg-white/10'
                                    }`}
                            >
                                For Suppliers
                            </button>
                        </div>
                    </div>
                </section>

                {/* Steps Section */}
                <section className="py-24 bg-slate-50 dark:bg-slate-950 relative">
                    <div className="container-width">
                        <div className="max-w-4xl mx-auto">
                            {activeTab === 'buyer' ? (
                                <div className="space-y-24">
                                    {/* Step 1 */}
                                    <div className="flex flex-col md:flex-row items-center gap-12 group">
                                        <div className="flex-1 md:text-right">
                                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-100 text-primary-700 font-bold text-xl mb-4 group-hover:scale-110 transition-transform">1</div>
                                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Browse & Discover</h3>
                                            <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                                                Search thousands of products from verified UK suppliers. Compare prices, check stock levels, and find exclusive deals—all in one place.
                                            </p>
                                        </div>
                                        <div className="flex-1">
                                            <div className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 rotate-2 group-hover:rotate-0 transition-transform duration-500">
                                                <div className="flex items-center gap-3 mb-4">
                                                    <Search className="h-5 w-5 text-primary-500" />
                                                    <div className="h-2 w-32 bg-slate-100 rounded-full"></div>
                                                </div>
                                                <div className="space-y-3">
                                                    {[1, 2, 3].map(i => (
                                                        <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                                                            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-lg"></div>
                                                            <div className="flex-1">
                                                                <div className="h-2 w-24 bg-slate-200 dark:bg-slate-700 rounded-full mb-2"></div>
                                                                <div className="h-2 w-16 bg-slate-100 dark:bg-slate-800 rounded-full"></div>
                                                            </div>
                                                            <div className="h-6 w-16 bg-primary-50 dark:bg-primary-900/30 rounded-full"></div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Step 2 */}
                                    <div className="flex flex-col md:flex-row-reverse items-center gap-12 group">
                                        <div className="flex-1 md:text-left">
                                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 text-blue-700 font-bold text-xl mb-4 group-hover:scale-110 transition-transform">2</div>
                                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">One-Click Ordering</h3>
                                            <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                                                Add items from multiple vendors to a single cart. We automatically group orders to minimize shipping costs and maximize efficiency.
                                            </p>
                                        </div>
                                        <div className="flex-1">
                                            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 -rotate-2 group-hover:rotate-0 transition-transform duration-500">
                                                <div className="flex items-center justify-between mb-6">
                                                    <span className="font-bold text-slate-900 dark:text-white">Cart Summary</span>
                                                    <ShoppingCart className="h-5 w-5 text-blue-500" />
                                                </div>
                                                <div className="space-y-2 mb-6">
                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-slate-500 dark:text-slate-400">Vendor A</span>
                                                        <span className="font-medium text-slate-900 dark:text-white">£150.00</span>
                                                    </div>
                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-slate-500 dark:text-slate-400">Vendor B</span>
                                                        <span className="font-medium text-slate-900 dark:text-white">£85.50</span>
                                                    </div>
                                                    <div className="h-px bg-slate-100 dark:bg-slate-800 my-2"></div>
                                                    <div className="flex justify-between font-bold text-slate-900 dark:text-white">
                                                        <span>Total</span>
                                                        <span>£235.50</span>
                                                    </div>
                                                </div>
                                                <Button className="w-full bg-blue-600 hover:bg-blue-700">Checkout</Button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Step 3 */}
                                    <div className="flex flex-col md:flex-row items-center gap-12 group">
                                        <div className="flex-1 md:text-right">
                                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 font-bold text-xl mb-4 group-hover:scale-110 transition-transform">3</div>
                                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Fast Delivery & Tracking</h3>
                                            <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                                                Get real-time updates as your order is processed, shipped, and delivered. Free next-day delivery on orders over £150.
                                            </p>
                                        </div>
                                        <div className="flex-1">
                                            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 rotate-2 group-hover:rotate-0 transition-transform duration-500">
                                                <div className="flex items-start gap-4 mb-6">
                                                    <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                                                        <Truck className="h-5 w-5" />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-slate-900 dark:text-white">Out for Delivery</h4>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400">Arriving by 2:00 PM</p>
                                                    </div>
                                                </div>
                                                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                                    <div className="h-full w-3/4 bg-emerald-500 rounded-full"></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-24">
                                    {/* Seller Step 1 */}
                                    <div className="flex flex-col md:flex-row items-center gap-12 group">
                                        <div className="flex-1 md:text-right">
                                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-accent-100 text-accent-700 font-bold text-xl mb-4 group-hover:scale-110 transition-transform">1</div>
                                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">List Your Products</h3>
                                            <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                                                Create your verified supplier profile and upload your catalog. Set your terms, minimum order values, and delivery zones.
                                            </p>
                                        </div>
                                        <div className="flex-1">
                                            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 rotate-2 group-hover:rotate-0 transition-transform duration-500">
                                                <Store className="h-12 w-12 text-accent-600 mb-4 mx-auto" />
                                                <div className="space-y-2 text-center">
                                                    <div className="h-3 w-3/4 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto"></div>
                                                    <div className="h-3 w-1/2 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto"></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Seller Step 2 */}
                                    <div className="flex flex-col md:flex-row-reverse items-center gap-12 group">
                                        <div className="flex-1 md:text-left">
                                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-purple-100 text-purple-700 font-bold text-xl mb-4 group-hover:scale-110 transition-transform">2</div>
                                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Receive Orders</h3>
                                            <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                                                Get notified instantly when businesses place orders. Manage everything from a dedicated dashboard.
                                            </p>
                                        </div>
                                        <div className="flex-1">
                                            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 -rotate-2 group-hover:rotate-0 transition-transform duration-500">
                                                <div className="flex items-center justify-between p-3 bg-purple-50 dark:bg-purple-900/20 rounded-xl mb-2">
                                                    <span className="font-semibold text-purple-900 dark:text-purple-300">New Order #1234</span>
                                                    <Badge className="bg-purple-200 text-purple-800 dark:bg-purple-900 dark:text-purple-200">Pending</Badge>
                                                </div>
                                                <div className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl">
                                                    <span className="font-semibold text-slate-900 dark:text-white">New Order #1233</span>
                                                    <Badge variant="outline" className="dark:border-slate-600 dark:text-slate-400">Processing</Badge>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Seller Step 3 */}
                                    <div className="flex flex-col md:flex-row items-center gap-12 group">
                                        <div className="flex-1 md:text-right">
                                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-orange-100 text-orange-700 font-bold text-xl mb-4 group-hover:scale-110 transition-transform">3</div>
                                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Guaranteed Payouts</h3>
                                            <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                                                We handle the billing and credit risk. You get paid on time, every time, directly to your bank account.
                                            </p>
                                        </div>
                                        <div className="flex-1">
                                            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 rotate-2 group-hover:rotate-0 transition-transform duration-500">
                                                <div className="text-center">
                                                    <div className="text-3xl font-bold text-slate-900 dark:text-white mb-1">£4,250.00</div>
                                                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-4">Payout Available</div>
                                                    <Button size="sm" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">Withdraw Funds</Button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* FAQ Preview */}
                <section className="py-24 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                    <div className="container-width">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Common Questions</h2>
                            <Link href="/help" className="text-primary-600 dark:text-primary-400 font-semibold hover:underline flex items-center justify-center gap-1">
                                Visit Help Center <ArrowRight className="h-4 w-4" />
                            </Link>
                        </div>

                        <div className="grid md:grid-cols-3 gap-8">
                            {[
                                { q: "Is there a minimum order?", a: "Minimums vary by supplier, usually starting around £50. We display this clearly on every product page." },
                                { q: "How do returns work?", a: "Simple. Report any issues within 24 hours of delivery and we'll handle the refund or replacement immediately." },
                                { q: "Can I get credit terms?", a: "Yes! Eligible businesses can apply for Net 30 or Net 60 payment terms directly through the platform." },
                            ].map((faq, i) => (
                                <div key={i} className="bg-slate-50 dark:bg-slate-800 p-8 rounded-2xl">
                                    <h4 className="font-bold text-slate-900 dark:text-white mb-3">{faq.q}</h4>
                                    <p className="text-slate-600 dark:text-slate-400">{faq.a}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Bottom CTA */}
                <section className="py-24 bg-slate-900 text-white text-center">
                    <div className="container-width">
                        <h2 className="text-4xl font-bold mb-6">Ready to get started?</h2>
                        <p className="text-xl text-slate-300 max-w-2xl mx-auto mb-10">
                            Join thousands of UK businesses saving time and money with Wholedropp.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <Link href="/auth/register">
                                <Button size="xl" className="bg-white text-slate-900 hover:bg-slate-100 font-bold px-8">
                                    Create Free Account
                                </Button>
                            </Link>
                            <Link href="/products">
                                <Button size="xl" variant="outline" className="text-white border-white/20 hover:bg-white/10 px-8">
                                    Browse Products
                                </Button>
                            </Link>
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}
