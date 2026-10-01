import { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { PremiumFooter } from '@/components/layouts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Store,
    CheckCircle2,
    XCircle,
    Smartphone,
    Truck,
    CreditCard,
    Clock,
    TrendingUp,
    ShoppingCart,
    Package,
    Wine,
    Cigarette,
    Coffee,
    Candy
} from 'lucide-react';

export const metadata: Metadata = {
    title: 'Corner Shops | All the Benefits of Booker. None of the Lock-in.',
    description: 'Modern wholesale for UK corner shops. Order online, next-day delivery, no minimums, no contracts. Join shops switching from cash & carry.',
};

export default function CornerShopsPage() {
    return (
        <div className="min-h-screen bg-white dark:bg-slate-950">
            <Navbar />

            {/* Hero Section */}
            <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-primary-900 to-slate-900 dark:from-slate-950 dark:via-primary-950 dark:to-slate-950 text-white">
                <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:32px_32px]" />

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
                    <div className="text-center max-w-4xl mx-auto">
                        <Badge variant="secondary" className="mb-6 bg-white/10 text-white border-white/20">
                            <Store className="h-3 w-3 mr-1" />
                            Built for UK Corner Shops
                        </Badge>

                        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6">
                            All the Benefits of Booker.<br />
                            <span className="text-primary-400">None of the Lock-in.</span>
                        </h1>

                        <p className="text-xl text-slate-300 mb-10 max-w-2xl mx-auto">
                            Order from your phone. Delivered tomorrow. No depot visits, no minimums, no contracts.
                            Join UK corner shops making the smart switch.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <Button size="lg" className="bg-white text-primary-600 hover:bg-primary-50">
                                Join Beta Program - First 50 Shops
                            </Button>

                            <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">
                                See How It Works
                            </Button>
                        </div>

                        <p className="text-sm text-slate-400 mt-6">
                            ✓ No credit card required  ✓ Setup in 5 minutes  ✓ Cancel anytime
                        </p>
                    </div>
                </div>
            </section>

            {/* Problem/Solution Section */}
            <section className="py-20 bg-slate-50 dark:bg-slate-900">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid lg:grid-cols-2 gap-16 items-center">
                        {/* Problem */}
                        <div>
                            <Badge variant="destructive" className="mb-4">
                                The Old Way
                            </Badge>
                            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
                                Tired of Wasting Time at Cash & Carry?
                            </h2>
                            <div className="space-y-4">
                                {[
                                    'Driving to depot wastes 2-3 hours every week',
                                    'Lugging heavy boxes in all weather',
                                    'Queuing at checkout when shop is busy',
                                    'Paying upfront kills your cash flow',
                                    'Symbol group contracts lock you in'
                                ].map((problem, i) => (
                                    <div key={i} className="flex items-start gap-3">
                                        <XCircle className="h-6 w-6 text-red-500 flex-shrink-0 mt-0.5" />
                                        <p className="text-slate-600 dark:text-slate-400">{problem}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Solution */}
                        <div>
                            <Badge variant="success" className="mb-4">
                                The Smart Way
                            </Badge>
                            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
                                Order From Your Phone. Delivered Tomorrow.
                            </h2>
                            <div className="space-y-4">
                                {[
                                    'Order in 2 minutes from your phone or laptop',
                                    'Delivered to your door by 12pm next day',
                                    'Focus on serving customers, not stocking shelves',
                                    'Pay on account with Net 30 terms (coming soon)',
                                    'No contracts - order what you need, when you need it'
                                ].map((solution, i) => (
                                    <div key={i} className="flex items-start gap-3">
                                        <CheckCircle2 className="h-6 w-6 text-green-500 flex-shrink-0 mt-0.5" />
                                        <p className="text-slate-600 dark:text-slate-400">{solution}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Comparison Table */}
            <section className="py-20">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h2 className="text-4xl font-bold text-slate-900 dark:text-white mb-4">
                            How We Compare
                        </h2>
                        <p className="text-xl text-slate-600 dark:text-slate-400">
                            Same products. Better experience.
                        </p>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-xl">
                            <thead>
                                <tr className="bg-slate-100 dark:bg-slate-800">
                                    <th className="p-6 text-left text-slate-600 dark:text-slate-400 font-semibold">
                                        Feature
                                    </th>
                                    <th className="p-6 text-center text-slate-600 dark:text-slate-400 font-semibold">
                                        Booker
                                    </th>
                                    <th className="p-6 text-center bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 font-bold">
                                        Us
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="p-6 font-medium text-slate-900 dark:text-white">
                                        <Smartphone className="h-5 w-5 inline mr-2" />
                                        Ordering
                                    </td>
                                    <td className="p-6 text-center text-slate-600 dark:text-slate-400">
                                        Drive to depot
                                    </td>
                                    <td className="p-6 text-center bg-primary-50/50 dark:bg-primary-950/50">
                                        <span className="text-green-600 dark:text-green-400 font-semibold">Order online</span>
                                    </td>
                                </tr>

                                <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="p-6 font-medium text-slate-900 dark:text-white">
                                        <Truck className="h-5 w-5 inline mr-2" />
                                        Delivery
                                    </td>
                                    <td className="p-6 text-center text-slate-600 dark:text-slate-400">
                                        Must collect
                                    </td>
                                    <td className="p-6 text-center bg-primary-50/50 dark:bg-primary-950/50">
                                        <span className="text-green-600 dark:text-green-400 font-semibold">Next-day delivery</span>
                                    </td>
                                </tr>

                                <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="p-6 font-medium text-slate-900 dark:text-white">
                                        <ShoppingCart className="h-5 w-5 inline mr-2" />
                                        Minimum Order
                                    </td>
                                    <td className="p-6 text-center text-slate-600 dark:text-slate-400">
                                        £50-100
                                    </td>
                                    <td className="p-6 text-center bg-primary-50/50 dark:bg-primary-950/50">
                                        <span className="text-green-600 dark:text-green-400 font-semibold">£0</span>
                                    </td>
                                </tr>

                                <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="p-6 font-medium text-slate-900 dark:text-white">
                                        <CreditCard className="h-5 w-5 inline mr-2" />
                                        Payment Terms
                                    </td>
                                    <td className="p-6 text-center text-slate-600 dark:text-slate-400">
                                        Pay on collection
                                    </td>
                                    <td className="p-6 text-center bg-primary-50/50 dark:bg-primary-950/50">
                                        <span className="text-green-600 dark:text-green-400 font-semibold">Net 30 (coming)</span>
                                    </td>
                                </tr>

                                <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="p-6 font-medium text-slate-900 dark:text-white">
                                        <Store className="h-5 w-5 inline mr-2" />
                                        Contracts
                                    </td>
                                    <td className="p-6 text-center text-slate-600 dark:text-slate-400">
                                        Symbol group lock-in
                                    </td>
                                    <td className="p-6 text-center bg-primary-50/50 dark:bg-primary-950/50">
                                        <span className="text-green-600 dark:text-green-400 font-semibold">None</span>
                                    </td>
                                </tr>

                                <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="p-6 font-medium text-slate-900 dark:text-white">
                                        <Clock className="h-5 w-5 inline mr-2" />
                                        Time Saved
                                    </td>
                                    <td className="p-6 text-center text-slate-600 dark:text-slate-400">
                                        -
                                    </td>
                                    <td className="p-6 text-center bg-primary-50/50 dark:bg-primary-950/50">
                                        <span className="text-green-600 dark:text-green-400 font-semibold">2-3 hours/week</span>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>

            {/* Category Showcase */}
            <section className="py-20 bg-slate-50 dark:bg-slate-900">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h2 className="text-4xl font-bold text-slate-900 dark:text-white mb-4">
                            Everything Your Shop Needs
                        </h2>
                        <p className="text-xl text-slate-600 dark:text-slate-400">
                            1000+ products from the brands you know
                        </p>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* Tobacco */}
                        <Link href="/products?category=tobacco" className="group">
                            <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 text-center hover:shadow-xl transition-all hover:-translate-y-1">
                                <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                                    <Cigarette className="h-8 w-8 text-amber-600 dark:text-amber-400" />
                                </div>
                                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                                    Tobacco & Cigarettes
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                    All major brands in stock
                                </p>
                                <Badge variant="secondary" className="mt-3">
                                    High Margin
                                </Badge>
                            </div>
                        </Link>

                        {/* Alcohol */}
                        <Link href="/products?category=alcohol" className="group">
                            <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 text-center hover:shadow-xl transition-all hover:-translate-y-1">
                                <div className="w-16 h-16 rounded-2xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                                    <Wine className="h-8 w-8 text-purple-600 dark:text-purple-400" />
                                </div>
                                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                                    Beer, Wine & Spirits
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                    Competitive wholesale prices
                                </p>
                                <Badge variant="secondary" className="mt-3">
                                    High Margin
                                </Badge>
                            </div>
                        </Link>

                        {/* Drinks */}
                        <Link href="/products?category=drinks" className="group">
                            <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 text-center hover:shadow-xl transition-all hover:-translate-y-1">
                                <div className="w-16 h-16 rounded-2xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                                    <Coffee className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                                </div>
                                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                                    Soft Drinks
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                    Coca-Cola, Pepsi & more
                                </p>
                                <Badge variant="secondary" className="mt-3">
                                    High Volume
                                </Badge>
                            </div>
                        </Link>

                        {/* Snacks */}
                        <Link href="/products?category=snacks" className="group">
                            <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 text-center hover:shadow-xl transition-all hover:-translate-y-1">
                                <div className="w-16 h-16 rounded-2xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                                    <Candy className="h-8 w-8 text-green-600 dark:text-green-400" />
                                </div>
                                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                                    Snacks & Confectionery
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                    Crisps, chocolate & sweets
                                </p>
                                <Badge variant="secondary" className="mt-3">
                                    Fast Sellers
                                </Badge>
                            </div>
                        </Link>
                    </div>

                    <div className="text-center mt-10">
                        <Link href="/products">
                            <Button size="lg" variant="outline">
                                <Package className="h-5 w-5 mr-2" />
                                Browse All Products
                            </Button>
                        </Link>
                    </div>
                </div>
            </section>

            {/* Beta CTA */}
            <section className="py-24 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h2 className="text-4xl sm:text-5xl font-bold text-white mb-6">
                        Join Our Beta Program
                    </h2>
                    <p className="text-xl text-primary-100 mb-8">
                        First 50 corner shops get special pricing + free delivery for first month
                    </p>

                    <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 max-w-2xl mx-auto">
                        <div className="space-y-4 text-left text-white mb-6">
                            <div className="flex items-center gap-3">
                                <CheckCircle2 className="h-6 w-6 text-green-400" />
                                <span>10% off your first 3 orders</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <CheckCircle2 className="h-6 w-6 text-green-400" />
                                <span>Free delivery for first month</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <CheckCircle2 className="h-6 w-6 text-green-400" />
                                <span>Direct phone support</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <CheckCircle2 className="h-6 w-6 text-green-400" />
                                <span>Help us shape the product</span>
                            </div>
                        </div>

                        <Link href="/beta">
                            <Button size="lg" className="w-full bg-white text-primary-600 hover:bg-primary-50">
                                Join Beta - First 50 Shops
                            </Button>
                        </Link>

                        <p className="text-sm text-primary-200 mt-4">
                            No credit card required • Setup in 5 minutes • Cancel anytime
                        </p>
                    </div>
                </div>
            </section>

            <PremiumFooter />
        </div>
    );
}
