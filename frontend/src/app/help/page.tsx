"use client";

import { useState } from "react";
import {
    Search,
    ShoppingBag,
    CreditCard,
    Truck,
    User,
    HelpCircle,
    MessageCircle,
    ChevronDown,
    ChevronRight,
    Mail,
    ArrowRight
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChatDialog } from "@/components/chat-dialog";

const FAQ_CATEGORIES = [
    { id: "orders", icon: ShoppingBag, label: "Orders & Shipping", color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400" },
    { id: "payments", icon: CreditCard, label: "Payments & Invoices", color: "text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400" },
    { id: "returns", icon: Truck, label: "Returns & Refunds", color: "text-orange-600 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-400" },
    { id: "account", icon: User, label: "Account Settings", color: "text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400" },
];

const FAQS = [
    {
        category: "orders",
        question: "Where is my order?",
        answer: "You can track your order status in real-time from your Dashboard > Orders. Once shipped, you'll see a tracking number and courier details.",
        keywords: "shipping, delivery, track, courier"
    },
    {
        category: "orders",
        question: "Can I modify my order after placing it?",
        answer: "Orders can be modified within 1 hour of placement if the status is still 'Pending'. After that, please contact support immediately.",
        keywords: "change, cancel, edit, update"
    },
    {
        category: "payments",
        question: "When will I be charged?",
        answer: "For credit card payments, a hold is placed securely upon checkout. The final charge is processed when the vendor confirms the order.",
        keywords: "billing, invoice, credit, card, bank"
    },
    {
        category: "returns",
        question: "What is the return and refund policy?",
        answer: "You have 14 days to request a return for damaged or incorrect items. Refunds are processed to your original payment method within 5-7 business days after approval.",
        keywords: "refund, money back, damaged, broken"
    },
    {
        category: "account",
        question: "How do I become a seller?",
        answer: "Click 'Become a Seller' in the footer to start your application. Verification typically takes 24-48 hours.",
        keywords: "vendor, supplier, sell, account"
    }
];

export default function HelpPage() {
    const [searchQuery, setSearchQuery] = useState("");
    const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

    const filteredFaqs = FAQS.filter(faq => {
        if (!searchQuery) return true;
        const terms = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
        const searchableText = `${faq.question} ${faq.answer} ${faq.keywords || ''}`.toLowerCase();
        return terms.every(term => searchableText.includes(term));
    });

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col font-sans transition-colors">
            <Navbar />

            <main className="flex-1">
                {/* Hero Search */}
                <section className="bg-slate-900 text-white py-20 relative overflow-hidden">
                    <div className="absolute inset-0 opacity-10 bg-[url('/grid.svg')]"></div>
                    <div className="container-width relative z-10 text-center">
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 mb-6 uppercase tracking-wider">
                            <HelpCircle className="h-3 w-3" /> Help Center
                        </span>
                        <h1 className="text-4xl md:text-5xl font-bold mb-6 font-display">How can we help you today?</h1>
                        <div className="max-w-2xl mx-auto relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search for answers (e.g., 'refunds', 'shipping')..."
                                className="w-full pl-12 pr-4 py-4 rounded-xl text-slate-900 dark:text-white dark:bg-slate-800 dark:placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-primary-500/30 shadow-2xl transition-colors"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                </section>

                {/* Categories */}
                <section className="py-12 -mt-10 relative z-20">
                    <div className="container-width">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {FAQ_CATEGORIES.map(cat => (
                                <button key={cat.id} className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-lg shadow-slate-200/50 dark:shadow-none hover:shadow-xl hover:-translate-y-1 transition-all text-center group border border-slate-100 dark:border-slate-700">
                                    <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-4 ${cat.color} group-hover:scale-110 transition-transform`}>
                                        <cat.icon className="h-6 w-6" />
                                    </div>
                                    <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">{cat.label}</h3>
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Support Options */}
                <section className="py-20">
                    <div className="container-width grid lg:grid-cols-3 gap-12">
                        <div className="lg:col-span-2">
                            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Frequently Asked Questions</h2>
                            <div className="space-y-4">
                                {filteredFaqs.length > 0 ? filteredFaqs.map((faq, idx) => (
                                    <div key={idx} className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden transition-all hover:border-slate-300 dark:hover:border-slate-600">
                                        <button
                                            onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
                                            className="w-full flex items-center justify-between p-5 text-left"
                                        >
                                            <span className="font-medium text-slate-900 dark:text-white">{faq.question}</span>
                                            <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform ${openFaqIndex === idx ? 'rotate-180' : ''}`} />
                                        </button>
                                        {openFaqIndex === idx && (
                                            <div className="px-5 pb-5 text-slate-600 dark:text-slate-300 animate-slide-down">
                                                {faq.answer}
                                            </div>
                                        )}
                                    </div>
                                )) : (
                                    <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 border-dashed">
                                        <p className="text-slate-500 dark:text-slate-400">No results found for "{searchQuery}"</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div>
                            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 sticky top-24">
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Still need help?</h3>
                                <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm">Our support team is available Mon-Fri, 9am - 5pm GMT.</p>

                                <div className="space-y-3">
                                    {/* Using ChatDialog Component trigger */}
                                    <ChatDialog partnerId={1} partnerName="Support Team" />

                                    <Button className="w-full justify-start gap-3" variant="primary" onClick={() => window.location.href = 'mailto:support@buyinggroup.com?subject=Support%20Request'}>
                                        <Mail className="h-4 w-4" /> Email Support
                                    </Button>
                                </div>

                                <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-700">
                                    <h4 className="font-semibold text-slate-900 dark:text-white text-sm mb-3">For Developers</h4>
                                    <Link href="/docs/api" className="flex items-center justify-between text-sm text-slate-500 hover:text-primary-600 group">
                                        API Documentation
                                        <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}
