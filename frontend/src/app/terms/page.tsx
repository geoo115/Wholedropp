"use client";

import { useRef, memo } from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Printer, ArrowRight, ShieldCheck, Calendar, Info } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const SECTIONS = [
    { id: "acceptance", title: "1. Acceptance of Terms" },
    { id: "verification", title: "2. Business Verification" },
    { id: "ordering", title: "3. Ordering and Payment" },
    { id: "credit", title: "4. Credit Facilities" },
    { id: "shipping", title: "5. Shipping and Delivery" },
    { id: "returns", title: "6. Returns and Disputes" },
    { id: "termination", title: "7. Termination" },
    { id: "liability", title: "8. Limitation of Liability" },
    { id: "governing-law", title: "9. Governing Law" },
];

export default function TermsPage() {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans">
            <Navbar />

            <main className="flex-1">
                {/* Header */}
                <div className="bg-slate-900 text-white py-16 relative overflow-hidden">
                    <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10"></div>
                    <div className="container-width relative z-10 text-center">
                        <Badge variant="outline" className="mb-4 border-white/20 text-white bg-white/10 backdrop-blur">
                            Legal Docs
                        </Badge>
                        <h1 className="text-3xl md:text-5xl font-bold font-display mb-4">Terms of Service</h1>
                        <div className="flex items-center justify-center gap-2 text-slate-300">
                            <Calendar className="h-4 w-4" />
                            <span>Last updated: January 9, 2026</span>
                            <span className="mx-2">•</span>
                            <span>Version 2.1</span>
                        </div>
                    </div>
                </div>

                <div className="container-width py-12 md:py-20">
                    <div className="flex flex-col lg:flex-row gap-12">
                        {/* Sidebar Navigation */}
                        <div className="lg:w-1/4">
                            <div className="sticky top-24 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
                                <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                                    <Info className="h-5 w-5 text-primary-600" />
                                    Contents
                                </h3>
                                <nav className="space-y-1">
                                    {SECTIONS.map((section) => (
                                        <Link
                                            key={section.id}
                                            href={`#${section.id}`}
                                            className="block text-sm py-2 px-3 rounded-lg text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                                        >
                                            {section.title}
                                        </Link>
                                    ))}
                                </nav>
                                <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col gap-3">
                                    <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                                        <Download className="h-4 w-4" /> Download PDF
                                    </Button>
                                    <Button variant="outline" size="sm" className="w-full justify-start gap-2" onClick={() => window.print()}>
                                        <Printer className="h-4 w-4" /> Print
                                    </Button>
                                    <Link href="/privacy">
                                        <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-slate-500">
                                            Privacy Policy <ArrowRight className="h-4 w-4" />
                                        </Button>
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="lg:w-3/4">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 md:p-12 prose prose-slate dark:prose-invert max-w-none prose-headings:font-display prose-headings:font-bold prose-headings:scroll-mt-28 prose-a:text-primary-600 dark:prose-a:text-primary-400 prose-a:no-underline hover:prose-a:underline">
                                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl p-6 mb-10 not-prose">
                                    <div className="flex gap-4">
                                        <ShieldCheck className="h-6 w-6 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                                        <div>
                                            <h4 className="font-bold text-blue-900 dark:text-blue-100 mb-1">Summary</h4>
                                            <p className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed">
                                                These terms govern your use of the Wholedropp B2B marketplace. Key points include requirement for business verification, payment terms adherence (including Net-60 credit lines), and our returns policy. By using the platform, you agree to these legal obligations.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <p className="lead">
                                    Welcome to Wholedropp. By accessing or using our website, mobile application, or any other services (collectively, the "Services"), you agree to be bound by these Terms of Service ("Terms").
                                </p>

                                <section id="acceptance" className="scroll-mt-24">
                                    <h3>1. Acceptance of Terms</h3>
                                    <p>
                                        By creating an account or using our Services, you agree to these Terms. If you do not agree, you may not use our Services. We may update these Terms from time to time, and your continued use of the Services constitutes acceptance of those changes.
                                    </p>
                                </section>

                                <section id="verification" className="scroll-mt-24">
                                    <h3>2. Business Verification</h3>
                                    <p>
                                        Wholedropp is a B2B marketplace. To purchase items, you must be a verified business entity. We reserve the right to request documentation (e.g., Company Registration Number, VAT Number) to verify your status.
                                    </p>
                                    <ul>
                                        <li>You must provide accurate and up-to-date business information.</li>
                                        <li>We reserve the right to suspend accounts that fail verification checks.</li>
                                        <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
                                    </ul>
                                </section>

                                <section id="ordering" className="scroll-mt-24">
                                    <h3>3. Ordering and Payment</h3>
                                    <p>
                                        Prices listed are wholesale prices exclusive of VAT unless otherwise stated. Payment must be made according to the terms agreed upon at checkout.
                                    </p>
                                    <p>
                                        We currently support the following payment methods:
                                    </p>
                                    <ul>
                                        <li>Credit/Debit Cards (Visa, Mastercard, Amex)</li>
                                        <li>Bank Transfer (BACS/Faster Payments)</li>
                                        <li>Approved Credit Facilities (Net-30, Net-60)</li>
                                    </ul>
                                </section>

                                <section id="credit" className="scroll-mt-24">
                                    <h3>4. Credit Facilities</h3>
                                    <p>
                                        Credit lines (e.g., Net-60 terms) are subject to credit approval and periodic review. We may adjust your credit limit or payment terms based on your payment history and financial standing. Failure to pay on time may result in late fees and suspension of your account.
                                    </p>
                                </section>

                                <section id="shipping" className="scroll-mt-24">
                                    <h3>5. Shipping and Delivery</h3>
                                    <p>
                                        Delivery times are estimates. Wholedropp is not liable for delays caused by third-party logistics providers or force majeure events. Risk of loss passes to you upon delivery.
                                    </p>
                                </section>

                                <section id="returns" className="scroll-mt-24">
                                    <h3>6. Returns and Disputes</h3>
                                    <p>
                                        Please refer to our Refunds Policy for detailed information on returns. Disputes regarding product quality must be reported within 48 hours of delivery.
                                    </p>
                                </section>

                                <section id="termination" className="scroll-mt-24">
                                    <h3>7. Termination</h3>
                                    <p>
                                        We reserve the right to suspend or terminate your account if you violate these Terms, misuse the platform, or engage in fraudulent activity.
                                    </p>
                                </section>

                                <section id="liability" className="scroll-mt-24">
                                    <h3>8. Limitation of Liability</h3>
                                    <p>
                                        To the maximum extent permitted by law, Wholedropp shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits or revenues.
                                    </p>
                                </section>

                                <section id="governing-law" className="scroll-mt-24">
                                    <h3>9. Governing Law</h3>
                                    <p>
                                        These Terms shall be governed by and construed in accordance with the laws of England and Wales, without regard to its conflict of law principles.
                                    </p>
                                </section>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
