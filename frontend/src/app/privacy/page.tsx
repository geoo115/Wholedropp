"use client";

import { useRef } from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Printer, ArrowRight, Lock, Calendar, Info, Eye, ShieldCheck } from "lucide-react";
import Link from "next/link";

const SECTIONS = [
    { id: "collection", title: "1. Information We Collect" },
    { id: "usage", title: "2. How We Use Information" },
    { id: "sharing", title: "3. Sharing of Information" },
    { id: "cookies", title: "4. Cookies & Tracking" },
    { id: "security", title: "5. Data Security" },
    { id: "rights", title: "6. Your Rights" },
    { id: "retention", title: "7. Data Retention" },
    { id: "contact", title: "8. Contact Us" },
];

export default function PrivacyPage() {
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
                        <h1 className="text-3xl md:text-5xl font-bold font-display mb-4">Privacy Policy</h1>
                        <div className="flex items-center justify-center gap-2 text-slate-300">
                            <Calendar className="h-4 w-4" />
                            <span>Last updated: January 9, 2026</span>
                            <span className="mx-2">•</span>
                            <span>GDPR Compliant</span>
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
                                    <Link href="/terms">
                                        <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-slate-500">
                                            Terms of Service <ArrowRight className="h-4 w-4" />
                                        </Button>
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="lg:w-3/4">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 md:p-12 prose prose-slate dark:prose-invert max-w-none prose-headings:font-display prose-headings:font-bold prose-headings:scroll-mt-28 prose-a:text-primary-600 dark:prose-a:text-primary-400 prose-a:no-underline hover:prose-a:underline">

                                <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 rounded-xl p-6 mb-10 not-prose">
                                    <div className="flex gap-4">
                                        <ShieldCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                                        <div>
                                            <h4 className="font-bold text-emerald-900 dark:text-emerald-100 mb-1">Your Privacy Matters</h4>
                                            <p className="text-sm text-emerald-700 dark:text-emerald-300 leading-relaxed">
                                                We value your trust and are transparent about how we handle your data. We never sell your personal information to third parties. We only use your data to provide and improve our services to you.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <p className="lead">
                                    At Wholedropp ("we," "our," or "us"), we are committed to protecting your privacy. This Privacy Policy explains how we collect, use, and share information about you when you use our websites and services.
                                </p>

                                <section id="collection" className="scroll-mt-24">
                                    <h3>1. Information We Collect</h3>
                                    <p>
                                        We collect information you provide directly to us, such as when you create an account, update your profile, place an order, or communicate with us. This may include:
                                    </p>
                                    <ul>
                                        <li><strong>Identity Data</strong>: Name, username, or similar identifier.</li>
                                        <li><strong>Contact Data</strong>: Billing address, delivery address, email address, and telephone numbers.</li>
                                        <li><strong>Financial Data</strong>: Bank account and payment card details (processed securely by Stripe).</li>
                                        <li><strong>Transaction Data</strong>: Details about payments to and from you and other details of products you have purchased from us.</li>
                                    </ul>
                                </section>

                                <section id="usage" className="scroll-mt-24">
                                    <h3>2. How We Use Your Information</h3>
                                    <p>
                                        We use your information effectively to provide the best possible experience. Specifically, we use it to:
                                    </p>
                                    <ul>
                                        <li>Process your orders and payments</li>
                                        <li>Verify your business status and eligibility for credit</li>
                                        <li>Communicate with you about your account and orders</li>
                                        <li>Improve our platform and services via analytics</li>
                                        <li>Detect and prevent fraud</li>
                                        <li>Comply with legal obligations</li>
                                    </ul>
                                </section>

                                <section id="sharing" className="scroll-mt-24">
                                    <h3>3. Sharing of Information</h3>
                                    <p>
                                        We may share your information with trusted partners to facilitate our services:
                                    </p>
                                    <ul>
                                        <li><strong>Suppliers</strong>: To fulfill your orders (shipping details only).</li>
                                        <li><strong>Service Providers</strong>: Payment processors (Stripe), logistics partners, and hosting providers.</li>
                                        <li><strong>Legal Authorities</strong>: If required by law or to protect our rights.</li>
                                    </ul>
                                </section>

                                <section id="cookies" className="scroll-mt-24">
                                    <h3>4. Cookies & Tracking</h3>
                                    <p>
                                        We use cookies to enhance your browsing experience, analyze site traffic, and personalize content. You can control cookie preferences through your browser settings.
                                    </p>
                                </section>

                                <section id="security" className="scroll-mt-24">
                                    <h3>5. Data Security</h3>
                                    <p>
                                        We implement industry-standard security measures including SSL encryption and secure servers to protect your data. However, no method of transmission over the Internet is 100% secure.
                                    </p>
                                </section>

                                <section id="rights" className="scroll-mt-24">
                                    <h3>6. Your Rights</h3>
                                    <p>
                                        Under data protection laws (including GDPR), you have rights including:
                                    </p>
                                    <ul>
                                        <li><strong>Access</strong>: Request a copy of your personal data.</li>
                                        <li><strong>Correction</strong>: Request correction of your personal data.</li>
                                        <li><strong>Erasure</strong>: Request deletion of your personal data ("Right to be forgotten").</li>
                                        <li><strong>Restriction</strong>: Request restriction of processing your personal data.</li>
                                    </ul>
                                </section>

                                <section id="retention" className="scroll-mt-24">
                                    <h3>7. Data Retention</h3>
                                    <p>
                                        We will only retain your personal data for as long as necessary to fulfill the purposes we collected it for, including for the purposes of satisfying any legal, accounting, or reporting requirements.
                                    </p>
                                </section>

                                <section id="contact" className="scroll-mt-24">
                                    <h3>8. Contact Us</h3>
                                    <p>
                                        If you have any questions about this Privacy Policy, please contact us at: <a href="mailto:privacy@wholedropp.com">privacy@wholedropp.com</a>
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
