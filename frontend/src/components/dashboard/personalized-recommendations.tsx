"use client";

import { useState, useEffect } from 'react';
import { Sparkles, TrendingUp, Clock, RefreshCw } from 'lucide-react';
import { Product, api } from '@/lib/api';
import { EnhancedProductCard } from '@/components/products/enhanced-product-card';
import { Button } from '@/components/ui/button';

interface PersonalizedRecommendationsProps {
    userId?: number;
    limit?: number;
    className?: string;
}

export function PersonalizedRecommendations({
    userId,
    limit = 4,
    className
}: PersonalizedRecommendationsProps) {
    const [recommendations, setRecommendations] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [recommendationType, setRecommendationType] = useState<'ai' | 'trending' | 'recent'>('ai');

    useEffect(() => {
        loadRecommendations();
    }, [userId, recommendationType]);

    const loadRecommendations = async () => {
        setLoading(true);
        try {
            const res = await api.getRecommendations({
                type: recommendationType,
                limit
            });

            if (res.success && res.data) {
                setRecommendations(res.data);
            } else {
                setRecommendations([]);
            }
        } catch (error) {
            console.error('Failed to load recommendations:', error);
            setRecommendations([]);
        } finally {
            setLoading(false);
        }
    };

    const getTitle = () => {
        switch (recommendationType) {
            case 'ai':
                return 'Recommended for You';
            case 'trending':
                return 'Trending Products';
            case 'recent':
                return 'Recently Added';
            default:
                return 'Recommended for You';
        }
    };

    const getIcon = () => {
        switch (recommendationType) {
            case 'ai':
                return Sparkles;
            case 'trending':
                return TrendingUp;
            case 'recent':
                return Clock;
            default:
                return Sparkles;
        }
    };

    const Icon = getIcon();

    return (
        <div className={`bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 ${className}`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                        <Icon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <h3 className="font-bold text-lg text-slate-900 dark:text-white">{getTitle()}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Based on your purchase history</p>
                    </div>
                </div>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={loadRecommendations}
                    disabled={loading}
                >
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </Button>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 mb-6">
                <button
                    onClick={() => setRecommendationType('ai')}
                    className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${recommendationType === 'ai'
                        ? 'bg-purple-600 text-white shadow-lg'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                >
                    <Sparkles className="h-3 w-3 inline mr-1" />
                    For You
                </button>
                <button
                    onClick={() => setRecommendationType('trending')}
                    className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${recommendationType === 'trending'
                        ? 'bg-purple-600 text-white shadow-lg'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                >
                    <TrendingUp className="h-3 w-3 inline mr-1" />
                    Trending
                </button>
                <button
                    onClick={() => setRecommendationType('recent')}
                    className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${recommendationType === 'recent'
                        ? 'bg-purple-600 text-white shadow-lg'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                >
                    <Clock className="h-3 w-3 inline mr-1" />
                    New
                </button>
            </div>

            {/* Products Grid */}
            {loading ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {Array.from({ length: limit }).map((_, i) => (
                        <div key={i} className="h-64 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
                    ))}
                </div>
            ) : recommendations.length === 0 ? (
                <div className="text-center py-12">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4">
                        <Sparkles className="h-8 w-8 text-slate-400" />
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 text-sm">
                        No recommendations yet. Start shopping to see personalized suggestions!
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {recommendations.map((product, index) => (
                        <EnhancedProductCard
                            key={product.id}
                            product={product}
                            viewMode="compact"
                            index={index}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
