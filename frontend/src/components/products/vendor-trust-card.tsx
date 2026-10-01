'use client';

import Link from 'next/link';
import { Vendor } from '@/lib/api';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { Button } from '@/components/ui/button';
import {
    Star,
    ShoppingBag,
    Clock,
    TrendingUp,
    MessageCircle,
    Store,
    CheckCircle2,
    Award
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface VendorTrustCardProps {
    vendor: Vendor;
    className?: string;
}

export function VendorTrustCard({ vendor, className }: VendorTrustCardProps) {
    // Calculate metrics
    const responseRate = 98; // Could come from vendor data
    const avgResponseTime = "< 2 hours"; // Could come from vendor data
    const fulfillmentRate = 99.5; // Could come from vendor data
    const yearsInBusiness = 5; // Could calculate from vendor.created_at

    return (
        <div className={cn("bg-white border border-slate-200 rounded-xl p-6 space-y-5", className)}>
            {/* Header */}
            <div className="flex items-start gap-4">
                {/* Vendor Logo */}
                <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-200">
                    <ImageWithFallback
                        src={vendor.logo_url || ''}
                        alt={vendor.name}
                        fill
                        className="object-cover"
                        fallbackType="vendor"
                        fallbackText={vendor.name}
                    />
                    {/* Verified Badge */}
                    <div className="absolute -top-1 -right-1 bg-primary-500 text-white rounded-full p-1">
                        <CheckCircle2 className="w-3 h-3" />
                    </div>
                </div>

                {/* Vendor Info */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <h3 className="font-bold text-lg text-slate-900 truncate">{vendor.name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="flex items-center gap-1">
                                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                    <span className="font-semibold text-slate-900">{vendor.rating?.toFixed(1)}</span>
                                </div>
                                <span className="text-sm text-slate-500">
                                    (reviews)
                                </span>
                            </div>
                        </div>

                        {/* Trust Badge */}
                        <div className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 whitespace-nowrap">
                            <Award className="w-3 h-3" />
                            Verified Seller
                        </div>
                    </div>

                    <p className="text-sm text-slate-600 mt-2 line-clamp-2">{vendor.description}</p>
                </div>
            </div>

            {/* Trust Metrics */}
            <div className="grid grid-cols-2 gap-3">
                {/* Response Rate */}
                <div className="bg-slate-50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                        <MessageCircle className="w-4 h-4 text-primary-600" />
                        <span className="text-xs font-medium text-slate-600">Response Rate</span>
                    </div>
                    <p className="text-lg font-bold text-slate-900">{responseRate}%</p>
                </div>

                {/* Response Time */}
                <div className="bg-slate-50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                        <Clock className="w-4 h-4 text-blue-600" />
                        <span className="text-xs font-medium text-slate-600">Avg Response</span>
                    </div>
                    <p className="text-lg font-bold text-slate-900">{avgResponseTime}</p>
                </div>

                {/* Fulfillment Rate */}
                <div className="bg-slate-50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                        <TrendingUp className="w-4 h-4 text-emerald-600" />
                        <span className="text-xs font-medium text-slate-600">Fulfillment</span>
                    </div>
                    <p className="text-lg font-bold text-slate-900">{fulfillmentRate}%</p>
                </div>

                {/* Total Orders */}
                <div className="bg-slate-50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                        <ShoppingBag className="w-4 h-4 text-purple-600" />
                        <span className="text-xs font-medium text-slate-600">Orders</span>
                    </div>
                    <p className="text-lg font-bold text-slate-900">{vendor.total_orders?.toLocaleString() || 0}</p>
                </div>
            </div>

            {/* Additional Info */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Store className="w-4 h-4" />
                    <span>Est. {new Date().getFullYear() - yearsInBusiness} • Products</span>
                </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-2 pt-2">
                <Button variant="outline" className="w-full gap-2">
                    <MessageCircle className="w-4 h-4" />
                    Contact
                </Button>
                <Link href={`/vendors/${vendor.id}`} className="w-full">
                    <Button className="w-full gap-2">
                        <Store className="w-4 h-4" />
                        View Store
                    </Button>
                </Link>
            </div>

            {/* Trust Indicators */}
            <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                <span className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-full font-medium">
                    <CheckCircle2 className="w-3 h-3" />
                    ID Verified
                </span>
                <span className="inline-flex items-center gap-1 text-xs bg-emerald-50 text-emerald-700 px-2 py-1 rounded-full font-medium">
                    <CheckCircle2 className="w-3 h-3" />
                    Business License
                </span>
                <span className="inline-flex items-center gap-1 text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded-full font-medium">
                    <Award className="w-3 h-3" />
                    Top Seller
                </span>
            </div>
        </div>
    );
}
