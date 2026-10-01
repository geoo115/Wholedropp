"use client";

import { WifiOff, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function OfflinePage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
            <div className="text-center max-w-md">
                <div className="w-20 h-20 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-6">
                    <WifiOff className="h-10 w-10 text-slate-400" />
                </div>
                <h1 className="text-2xl font-bold text-slate-900 mb-2">You're Offline</h1>
                <p className="text-slate-600 mb-6">
                    Check your internet connection and try again. Your cart and recent products are still available.
                </p>
                <button // Using standard button for now if Button component import fails, relying on global styles or will fix import
                    onClick={() => window.location.reload()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                    <RefreshCw className="h-4 w-4" />
                    Try Again
                </button>
            </div>
        </div>
    );
}
