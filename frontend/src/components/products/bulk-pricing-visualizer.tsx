import { formatGBP } from '@/lib/utils';
import { TrendingDown, Package } from 'lucide-react';

interface PricingTier {
    min_qty: number;
    max_qty?: number;
    price: number;
    discount_percent: number;
}

interface BulkPricingVisualizerProps {
    tiers: PricingTier[];
    basePrice: number;
    className?: string;
}

export function BulkPricingVisualizer({ tiers, basePrice, className }: BulkPricingVisualizerProps) {
    if (!tiers || tiers.length === 0) return null;

    return (
        <div className={`bg-gradient-to-br from-emerald-50 via-blue-50 to-purple-50 dark:from-emerald-900/20 dark:via-blue-900/20 dark:to-purple-900/20 rounded-2xl p-6 border border-emerald-200/50 dark:border-emerald-800/50 ${className}`}>
            <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <TrendingDown className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">Volume Discounts</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">Save more when you buy in bulk</p>
                </div>
            </div>

            <div className="space-y-3">
                {tiers.map((tier, index) => {
                    const savings = basePrice - tier.price;
                    const savingsPercent = tier.discount_percent || ((savings / basePrice) * 100);

                    return (
                        <div
                            key={index}
                            className="flex items-center justify-between p-4 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl border border-slate-200/50 dark:border-slate-700/50 hover:scale-102 transition-transform duration-200"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-emerald-500 to-blue-500 flex items-center justify-center text-white font-bold shadow-lg">
                                    {tier.min_qty}+
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <Package className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {tier.min_qty}{tier.max_qty ? `-${tier.max_qty}` : '+'} units
                                        </span>
                                    </div>
                                    {savingsPercent > 0 && (
                                        <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                                            Save {savingsPercent.toFixed(0)}%
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                                    {formatGBP(tier.price)}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">per unit</div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-xs text-blue-800 dark:text-blue-300 text-center">
                    💡 <span className="font-semibold">Pro tip:</span> Order in bulk to maximize your savings!
                </p>
            </div>
        </div>
    );
}
