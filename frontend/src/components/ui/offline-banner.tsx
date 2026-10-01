/**
 * Offline Banner Component
 * 
 * Displays connection status and pending order count.
 * Automatically syncs when connection is restored.
 */

'use client';

import { useEffect, useState } from 'react';
import { WifiOff, Wifi, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { offlineQueue } from '@/lib/offline-queue';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

export function OfflineBanner() {
    const [isOffline, setIsOffline] = useState(false);
    const [pendingCount, setPendingCount] = useState(0);
    const [isSyncing, setIsSyncing] = useState(false);
    const [lastSyncResult, setLastSyncResult] = useState<{ success: number; failed: number } | null>(null);

    // Monitor online/offline status
    useEffect(() => {
        const updateOnlineStatus = () => {
            setIsOffline(!navigator.onLine);
        };

        updateOnlineStatus();

        window.addEventListener('online', updateOnlineStatus);
        window.addEventListener('offline', updateOnlineStatus);

        return () => {
            window.removeEventListener('online', updateOnlineStatus);
            window.removeEventListener('offline', updateOnlineStatus);
        };
    }, []);

    // Update pending count
    useEffect(() => {
        const updatePendingCount = async () => {
            try {
                const stats = await offlineQueue.getQueueStats();
                setPendingCount(stats.pending);
            } catch (error) {
                console.error('Failed to get queue stats:', error);
            }
        };

        updatePendingCount();

        // Poll every 5 seconds
        const interval = setInterval(updatePendingCount, 5000);

        return () => clearInterval(interval);
    }, []);

    // Auto-sync when coming back online
    useEffect(() => {
        if (!isOffline && pendingCount > 0 && !isSyncing) {
            handleSync();
        }
    }, [isOffline, pendingCount]);

    const handleSync = async () => {
        setIsSyncing(true);
        setLastSyncResult(null);

        try {
            const result = await offlineQueue.syncPendingOrders(api);
            setLastSyncResult(result);

            // Update pending count
            const stats = await offlineQueue.getQueueStats();
            setPendingCount(stats.pending);
        } catch (error) {
            console.error('Sync failed:', error);
        } finally {
            setIsSyncing(false);
        }
    };

    // Don't show banner if online and no pending orders
    if (!isOffline && pendingCount === 0 && !lastSyncResult) {
        return null;
    }

    return (
        <div
            className={cn(
                "fixed top-0 inset-x-0 z-50 py-2 px-4 text-sm font-medium transition-all",
                isOffline
                    ? "bg-amber-500 text-white"
                    : pendingCount > 0
                        ? "bg-blue-500 text-white"
                        : "bg-emerald-500 text-white"
            )}
        >
            <div className="container-width flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                    {isOffline ? (
                        <>
                            <WifiOff className="h-4 w-4 animate-pulse" />
                            <span>You're offline. Orders will sync when connection returns.</span>
                        </>
                    ) : isSyncing ? (
                        <>
                            <RefreshCw className="h-4 w-4 animate-spin" />
                            <span>Syncing {pendingCount} pending order{pendingCount !== 1 ? 's' : ''}...</span>
                        </>
                    ) : lastSyncResult ? (
                        <>
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                                Synced {lastSyncResult.success} order{lastSyncResult.success !== 1 ? 's' : ''}
                                {lastSyncResult.failed > 0 && `, ${lastSyncResult.failed} failed`}
                            </span>
                        </>
                    ) : (
                        <>
                            <Wifi className="h-4 w-4" />
                            <span>Back online!</span>
                        </>
                    )}

                    {pendingCount > 0 && !isSyncing && (
                        <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs font-bold">
                            {pendingCount} pending
                        </span>
                    )}
                </div>

                {!isOffline && pendingCount > 0 && !isSyncing && (
                    <button
                        onClick={handleSync}
                        className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full text-xs font-bold transition-colors"
                    >
                        <RefreshCw className="h-3 w-3" />
                        Sync Now
                    </button>
                )}
            </div>
        </div>
    );
}
