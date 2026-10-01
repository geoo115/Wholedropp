"use client";

import { useState } from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mail, Phone, MapPin, Send, HelpCircle, MessageSquare } from "lucide-react";

export default function ContactPage() {
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1500));
        setLoading(false);
        setSent(true);
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
            <Navbar />

            <main className="flex-1">
                {/* Header */}
                <div className="bg-slate-50 dark:bg-slate-950 py-16 md:py-24 relative overflow-hidden">
                    <div className="absolute inset-0 z-0 opacity-[0.03] bg-[url('/grid.svg')]"></div>
                    <div className="container-width relative z-10 text-center">
                        <h1 className="text-4xl md:text-5xl font-bold font-display text-slate-900 dark:text-white mb-6">Contact Us</h1>
                        <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                            Have a question about our platform, credit lines, or logistics? We're here to help.
                        </p>
                    </div>
                </div>

                <div className="container-width -mt-10 relative z-20 pb-20">
                    <div className="grid lg:grid-cols-3 gap-8">
                        {/* Contact Info Cards */}
                        <div className="lg:col-span-1 space-y-6">
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                                <div className="w-12 h-12 rounded-xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 dark:text-primary-400 mb-4">
                                    <HelpCircle className="h-6 w-6" />
                                </div>
                                <h3 className="font-bold text-slate-900 dark:text-white text-lg mb-2">Customer Support</h3>
                                <p className="text-slate-500 dark:text-slate-400 mb-4">For help with orders and account issues.</p>
                                <a href="mailto:support@wholedropp.com" className="text-primary-600 dark:text-primary-400 font-bold hover:underline">support@wholedropp.com</a>
                            </div>

                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                                <div className="w-12 h-12 rounded-xl bg-accent-50 dark:bg-accent-900/30 flex items-center justify-center text-accent-600 dark:text-accent-400 mb-4">
                                    <MessageSquare className="h-6 w-6" />
                                </div>
                                <h3 className="font-bold text-slate-900 dark:text-white text-lg mb-2">Sales & Partnerships</h3>
                                <p className="text-slate-500 dark:text-slate-400 mb-4">For supplier onboarding and bulk deals.</p>
                                <a href="mailto:sales@wholedropp.com" className="text-accent-600 dark:text-accent-400 font-bold hover:underline">sales@wholedropp.com</a>
                            </div>

                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 mb-4">
                                    <MapPin className="h-6 w-6" />
                                </div>
                                <h3 className="font-bold text-slate-900 dark:text-white text-lg mb-2">Office</h3>
                                <p className="text-slate-500 dark:text-slate-400">
                                    123 Business Park<br />
                                    London, EC1A 1BB<br />
                                    United Kingdom
                                </p>
                            </div>
                        </div>

                        {/* Contact Form */}
                        <div className="lg:col-span-2">
                            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl p-8 md:p-12 border border-slate-100 dark:border-slate-800">
                                {sent ? (
                                    <div className="text-center py-12">
                                        <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                                            <Send className="h-10 w-10 text-green-600 dark:text-green-400" />
                                        </div>
                                        <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Message Sent!</h2>
                                        <p className="text-slate-600 dark:text-slate-400 mb-8 max-w-md mx-auto">
                                            Thanks for reaching out. Our team will get back to you within 24 hours.
                                        </p>
                                        <Button onClick={() => setSent(false)} variant="outline">Send another message</Button>
                                    </div>
                                ) : (
                                    <form onSubmit={handleSubmit} className="space-y-6">
                                        <div>
                                            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Send us a message</h2>
                                            <p className="text-slate-500 dark:text-slate-400 mb-8">Fill out the form below and we'll route your inquiry to the right team.</p>
                                        </div>

                                        <div className="grid sm:grid-cols-2 gap-6">
                                            <Input label="First Name" placeholder="John" required />
                                            <Input label="Last Name" placeholder="Doe" required />
                                        </div>

                                        <Input label="Email Address" type="email" placeholder="john@company.com" required leftIcon={<Mail className="h-4 w-4" />} />

                                        <div className="space-y-1.5">
                                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Message</label>
                                            <textarea
                                                className="w-full min-h-[150px] rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white p-4 text-sm focus:border-primary-500 focus:outline-none transition-colors"
                                                placeholder="How can we help you?"
                                                required
                                            ></textarea>
                                        </div>

                                        <Button type="submit" size="lg" className="w-full font-bold" loading={loading} shine>
                                            Send Message
                                            <Send className="ml-2 h-4 w-4" />
                                        </Button>
                                    </form>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
