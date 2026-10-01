import { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    ShoppingBag,
    Repeat,
    Clock,
    TrendingUp,
    Star,
    Package
} from 'lucide-react';

export const metadata: Metadata = {
    title: 'Quick Reorder | Fast Restocking for Your Shop',
    description: 'Reorder your essentials in seconds. One-click repeat orders based on your purchase history.',
};

// Mock data - will be replaced with real API
const frequentlyOrdered = [
    {
        id: 1,
        name: 'Coca-Cola 330ml Cans (24 pack)',
        lastOrdered: '3 days ago',
        avgQuantity: 4,
        price: 8.99,
        image: '/placeholder-product.jpg'
    },
    {
        id: 2,
        name: 'Walkers Crisps Variety (32 pack)',
        lastOrdered: '5 days ago',
        avgQuantity: 6,
        price: 7.49,
        image: '/placeholder-product.jpg'
    },
    {
        id: 3,
        name: 'Dairy Milk Chocolate Bars (48 pack)',
        lastOrdered: '1 week ago',
        avgQuantity: 3,
        price: 15.99,
        image: '/placeholder-product.jpg'
    },
    {
        id: 4,
        name: 'Lucozade Original 380ml (24 pack)',
        lastOrdered: '1 week ago',
        avgQuantity: 2,
        price: 11.99,
        image: '/placeholder-product.jpg'
    },
];

export default function QuickReorderPage() {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-2">
                        Quick Reorder
                    </h1>
                    <p className="text-slate-600 dark:text-slate-400">
                        Restock your shop in seconds with one-click repeat orders
                    </p>
                </div>

                {/* Last Week's Order */}
                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Clock className="h-5 w-5 text-primary-600" />
                            Last Week's Order
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                            Order from 13 Jan 2026 • £245.67 • 18 items
                        </p>
                        <Button className="w-full sm:w-auto">
                            <Repeat className="h-4 w-4 mr-2" />
                            Reorder All (£245.67)
                        </Button>
                    </CardContent>
                </Card>

                {/* Frequently Ordered */}
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                        <Star className="h-6 w-6 text-amber-500" />
                        Your Essentials
                    </h2>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {frequentlyOrdered.map((product) => (
                            <Card key={product.id} className="hover:shadow-lg transition-shadow">
                                <CardContent className="p-4">
                                    <div className="flex gap-4">
                                        <div className="w-20 h-20 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
                                            <Package className="h-8 w-8 text-slate-400" />
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-semibold text-sm text-slate-900 dark:text-white mb-1 line-clamp-2">
                                                {product.name}
                                            </h3>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                                                Last ordered: {product.lastOrdered}
                                            </p>
                                            <p className="text-lg font-bold text-primary-600 dark:text-primary-400">
                                                £{product.price.toFixed(2)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-4 flex items-center gap-2">
                                        <div className="flex items-center border border-slate-300 dark:border-slate-700 rounded-lg">
                                            <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                                                <span className="text-lg">−</span>
                                            </button>
                                            <span className="px-4 py-2 text-sm font-semibold border-x border-slate-300 dark:border-slate-700">
                                                {product.avgQuantity}
                                            </span>
                                            <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                                                <span className="text-lg">+</span>
                                            </button>
                                        </div>

                                        <Button size="sm" className="flex-1">
                                            <ShoppingBag className="h-4 w-4 mr-1" />
                                            Add
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>

                {/* Running Low? */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-orange-500" />
                            Suggested Restock
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                            Based on your ordering patterns, you might be running low on these items:
                        </p>

                        <div className="space-y-3">
                            {['Red Bull Energy Drink (24 pack)', 'Mars Bars (48 pack)', 'Haribo Starmix (12 pack)'].map((item, i) => (
                                <div key={i} className="flex items-center justify-between py-3 border-b border-slate-200 dark:border-slate-800 last:border-0">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                            <Package className="h-6 w-6 text-slate-400" />
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-900 dark:text-white text-sm">{item}</p>
                                            <p className="text-xs text-slate-500">Usually ordered every 7 days</p>
                                        </div>
                                    </div>
                                    <Button size="sm" variant="outline">
                                        Add to Cart
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
