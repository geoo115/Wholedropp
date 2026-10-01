import { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { PremiumFooter } from '@/components/layouts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    CheckCircle2,
    Sparkles,
    Gift,
    Clock,
    Phone,
    Users,
    ArrowRight
} from 'lucide-react';

export const metadata: Metadata = {
    title: 'Join Beta Program | First 50 Corner Shops',
    description: 'Be one of the first 50 UK corner shops to join our beta. Get 10% off first 3 orders + free delivery for first month.',
};

export default function BetaPage() {
    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:to-slate-900">
            <Navbar />

            {/* Hero */}
            <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
                <div className="text-center">
                    <Badge variant="secondary" className="mb-6 bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-400 border-primary-200 dark:border-primary-800">
                        <Sparkles className="h-3 w-3 mr-1" />
                        Beta Program - Limited Spots
                    </Badge>

                    <h1 className="text-5xl sm:text-6xl font-bold text-slate-900 dark:text-white mb-6">
                        Join Our Beta Program
                    </h1>

                    <p className="text-xl text-slate-600 dark:text-slate-400 mb-8 max-w-2xl mx-auto">
                        Be one of the first 50 corner shops to experience the future of wholesale ordering.
                        Get exclusive benefits and help shape our product.
                    </p>

                    <div className="inline-flex items-center gap-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-full px-6 py-3 mb-12">
                        <Users className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        <span className="text-amber-900 dark:text-amber-100 font-semibold">
                            27 of 50 spots remaining
                        </span>
                    </div>
                </div>
            </section>

            {/* Benefits */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid md:grid-cols-2 gap-8 mb-16">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800">
                        <Gift className="h-12 w-12 text-green-500 mb-4" />
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                            Exclusive Beta Pricing
                        </h3>
                        <div className="space-y-3">
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">10% off first 3 orders</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">Save immediately on your first purchases</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">Free delivery for first month</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">No delivery fees for 30 days</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">Priority access to Net 30</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">First to get payment terms when launched</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800">
                        <Phone className="h-12 w-12 text-blue-500 mb-4" />
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                            Premium Support
                        </h3>
                        <div className="space-y-3">
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">Direct phone line</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">Skip the queue, talk to us directly</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">Personal onboarding call</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">We'll walk you through everything</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">Dedicated account manager</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">One person who knows your business</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800">
                        <Sparkles className="h-12 w-12 text-purple-500 mb-4" />
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                            Shape the Product
                        </h3>
                        <div className="space-y-3">
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-purple-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">Request products</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">Tell us what you need stocked</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-purple-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">Feature requests</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">Your feedback drives our roadmap</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-purple-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">Beta group community</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">Connect with other forward-thinking shops</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800">
                        <Clock className="h-12 w-12 text-amber-500 mb-4" />
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                            No Long-term Commitment
                        </h3>
                        <div className="space-y-3">
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">No contracts</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">Stop anytime, no questions asked</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">No minimum orders</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">Order exactly what you need</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <strong className="text-slate-900 dark:text-white">Keep the benefits</strong>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">Your discounts stay even after beta</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Application Form */}
            <section className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="bg-gradient-to-br from-primary-50 to-primary-100 dark:from-primary-950/20 dark:to-primary-900/20 rounded-3xl p-8 sm:p-12 border border-primary-200 dark:border-primary-900">
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-6 text-center">
                        Apply for Beta Access
                    </h2>

                    <form className="space-y-6">
                        <div>
                            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                                Business Name *
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. Manchester Corner Shop"
                                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                                Location (City/Town) *
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. Manchester"
                                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                                Current Supplier
                            </label>
                            <select className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500">
                                <option>Booker</option>
                                <option>Bestway</option>
                                <option>Nisa</option>
                                <option>Parfetts</option>
                                <option>Dhamecha</option>
                                <option>Other</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                                Average Weekly Spend
                            </label>
                            <select className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500">
                                <option>Under £500</option>
                                <option>£500 - £1,000</option>
                                <option>£1,000 - £2,000</option>
                                <option>£2,000 - £5,000</option>
                                <option>Over £5,000</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                                Phone Number *
                            </label>
                            <input
                                type="tel"
                                placeholder="07XXX XXXXXX"
                                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                                Email Address *
                            </label>
                            <input
                                type="email"
                                placeholder="you@example.com"
                                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                required
                            />
                        </div>

                        <Button type="submit" size="lg" className="w-full">
                            Join Beta Program
                            <ArrowRight className="h-5 w-5 ml-2" />
                        </Button>

                        <p className="text-xs text-center text-slate-600 dark:text-slate-400">
                            By applying, you agree to our Terms & Conditions and Privacy Policy.
                            We'll call you within 24 hours to get you set up.
                        </p>
                    </form>
                </div>
            </section>

            {/* FAQ */}
            <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-10 text-center">
                    Common Questions
                </h2>

                <div className="space-y-6">
                    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-800">
                        <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                            When does the beta start?
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400">
                            We're onboarding shops now. Once you apply, we'll call within 24 hours to set you up and place your first order.
                        </p>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-800">
                        <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                            How long does beta last?
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400">
                            The beta program runs for 3 months. After that, you'll automatically continue as a regular customer (keeping your beta benefits).
                        </p>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-800">
                        <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                            What if I change my mind?
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400">
                            No problem. There are no contracts or commitments. You can stop ordering anytime with no penalty.
                        </p>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-800">
                        <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                            Do you deliver to my area?
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400">
                            We currently deliver across England. Scotland, Wales, and Northern Ireland coming soon. We'll confirm coverage when you apply.
                        </p>
                    </div>
                </div>
            </section>

            <PremiumFooter />
        </div>
    );
}
