"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Gift, Check, ArrowRight, ShieldCheck, Mail } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";

export default function ReferralLandingPage() {
    const params = useParams();
    const code = params.code as string;
    const [loading, setLoading] = useState(true);
    const [referrerName, setReferrerName] = useState("A Friend");

    useEffect(() => {
        // Simulate fetching referrer details
        const fetchReferrer = async () => {
            await new Promise(resolve => setTimeout(resolve, 800));
            // In real app, call API to validate code and get name
            if (code.includes("DEMO")) setReferrerName("John Doe");
            else if (code.includes("USER")) setReferrerName("Antigravity");
            setLoading(false);
        };
        fetchReferrer();
    }, [code]);

    return (
        <div className="min-h-screen bg-slate-50 relative overflow-hidden">
            {/* Background Decoration */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-0 left-0 right-0 h-96 bg-primary-900/5 -skew-y-3 origin-top-left transform" />
            </div>

            <header className="relative z-10 border-b bg-white/80 backdrop-blur-md sticky top-0">
                <div className="container-width h-20 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2.5">
                        <Logo />
                    </Link>
                    <div className="flex items-center gap-4 text-sm text-slate-600 font-medium">
                        <Link href="/auth/login">
                            <Button variant="ghost" size="sm">Sign in</Button>
                        </Link>
                    </div>
                </div>
            </header>

            <main className="container-width py-12 relative z-10">
                <div className="max-w-xl mx-auto text-center space-y-8 animate-fade-in-up">

                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-100 text-green-700 font-bold text-sm mb-4">
                        <Gift className="h-4 w-4" />
                        Gift Unlocked
                    </div>

                    <h1 className="text-4xl sm:text-5xl font-bold font-display text-slate-900 leading-tight">
                        {loading ? <span className="animate-pulse bg-slate-200 text-transparent rounded">Your friend</span> : `Your friend ${referrerName}`}
                        <br />sent you £50.
                    </h1>

                    <p className="text-xl text-slate-600 leading-relaxed">
                        Join <strong>Wholedropp</strong> today to claim your credit on your first wholesale order.
                    </p>

                    <div className="bg-white rounded-3xl shadow-xl p-8 border border-slate-100 text-left space-y-4">
                        <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                            <div className="p-3 bg-white rounded-lg shadow-sm">
                                <Check className="h-6 w-6 text-green-500" />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-900">£50 Credit Applied</h3>
                                <p className="text-sm text-slate-500">Valid for 30 days on orders over £500</p>
                            </div>
                        </div>

                        <div className="space-y-3 pt-4">
                            <Link href={`/auth/register?ref=${code}`}>
                                <Button size="xl" variant="primary" className="w-full text-lg shadow-xl shadow-primary-500/20" shine>
                                    Claim My £50 Credit
                                    <ArrowRight className="ml-2 h-5 w-5" />
                                </Button>
                            </Link>
                            <p className="text-xs text-center text-slate-400">
                                By joining, you agree to our Terms & Conditions.
                            </p>
                        </div>
                    </div>

                    <div className="pt-8 grid grid-cols-3 gap-4 text-center">
                        <div>
                            <h4 className="font-bold text-2xl text-slate-900">2,000+</h4>
                            <p className="text-sm text-slate-500">Verified Brands</p>
                        </div>
                        <div>
                            <h4 className="font-bold text-2xl text-slate-900">Weekly</h4>
                            <p className="text-sm text-slate-500">New Drops</p>
                        </div>
                        <div>
                            <h4 className="font-bold text-2xl text-slate-900">0%</h4>
                            <p className="text-sm text-slate-500">Buyer Fees</p>
                        </div>
                    </div>

                </div>
            </main>
        </div>
    );
}
