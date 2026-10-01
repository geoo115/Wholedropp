"use client";

import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { ShieldCheck, Lock, Award } from "lucide-react";
import { useState, useEffect } from "react";

export function Footer() {
    const [year, setYear] = useState(2026); // Default to avoid hydration mismatch

    useEffect(() => {
        setYear(new Date().getFullYear());
    }, []);

    return (
        <footer className="bg-slate-950 text-white pt-20 pb-10">
            <div className="container-width">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-12 mb-16">
                    {/* Brand & Newsletter */}
                    <div className="md:col-span-4 space-y-6">
                        <Link href="/" className="flex items-center gap-2.5 text-white">
                            <Logo variant="light" />
                        </Link>
                        <p className="text-slate-400 max-w-sm leading-relaxed text-sm">
                            Empowering businesses with seamless procurement and embedded finance. Join the future of B2B commerce today.
                        </p>

                        <div className="p-6 bg-slate-900 rounded-2xl border border-slate-800 mt-6">
                            <h4 className="font-bold text-white mb-2">Free Delivery on Orders Over £100</h4>
                            <p className="text-xs text-slate-400 mb-4">Sign up today and start saving.</p>
                            <Link href="/auth/register" className="block w-full bg-primary-600 hover:bg-primary-500 text-center py-2 rounded-lg text-sm font-bold transition-colors">
                                Get Started
                            </Link>
                        </div>
                    </div>

                    {/* Links Columns */}
                    <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
                        <div>
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-6">Marketplace</h4>
                            <ul className="space-y-3">
                                <li><Link href="/products" className="text-sm text-slate-300 hover:text-white transition-colors">Browse Products</Link></li>
                                <li><Link href="/vendors" className="text-sm text-slate-300 hover:text-white transition-colors">Top Vendors</Link></li>
                                <li><Link href="/deals" className="text-sm text-slate-300 hover:text-white transition-colors">Daily Deals</Link></li>
                                <li><Link href="/how-it-works" className="text-sm text-slate-300 hover:text-white transition-colors">How it Works</Link></li>
                            </ul>
                        </div>

                        <div>
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-6">Company</h4>
                            <ul className="space-y-3">
                                <li><Link href="/about" className="text-sm text-slate-300 hover:text-white transition-colors">About Us</Link></li>
                                <li><Link href="/careers" className="text-sm text-slate-300 hover:text-white transition-colors">Careers</Link></li>
                                <li><Link href="/blog" className="text-sm text-slate-300 hover:text-white transition-colors">Blog</Link></li>
                                <li><Link href="/contact" className="text-sm text-slate-300 hover:text-white transition-colors">Contact</Link></li>
                            </ul>
                        </div>

                        <div>
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-6">Legal</h4>
                            <ul className="space-y-3">
                                <li><Link href="/terms" className="text-sm text-slate-300 hover:text-white transition-colors">Terms of Service</Link></li>
                                <li><Link href="/privacy" className="text-sm text-slate-300 hover:text-white transition-colors">Privacy Policy</Link></li>
                                <li><Link href="/cookies" className="text-sm text-slate-300 hover:text-white transition-colors">Cookie Policy</Link></li>
                                <li><Link href="/refunds" className="text-sm text-slate-300 hover:text-white transition-colors">Refund Policy</Link></li>
                            </ul>
                        </div>

                        <div>
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-6">Trust & Safety</h4>
                            <ul className="space-y-3">
                                <li className="flex items-center gap-2 text-sm text-slate-300">
                                    <ShieldCheck className="h-4 w-4 text-emerald-500" /> FCA Regulated
                                </li>
                                <li className="flex items-center gap-2 text-sm text-slate-300">
                                    <Lock className="h-4 w-4 text-emerald-500" /> SSL Secure
                                </li>
                                <li className="flex items-center gap-2 text-sm text-slate-300">
                                    <Award className="h-4 w-4 text-amber-500" /> Verified Reviews
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-6">
                    <p className="text-sm text-slate-500">
                        © {year} Wholedropp Marketplace Ltd. All rights reserved.
                    </p>

                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-3 opacity-60 grayscale hover:grayscale-0 transition-all duration-300">
                            {/* Payment methods icons would go here */}
                            <div className="h-6 w-10 bg-white/10 rounded flex items-center justify-center text-xs text-white">VISA</div>
                            <div className="h-6 w-10 bg-white/10 rounded flex items-center justify-center text-xs text-white">MC</div>
                            <div className="h-6 w-10 bg-white/10 rounded flex items-center justify-center text-xs text-white">AMEX</div>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
