'use client';

import { useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface PriceDropAlertProps {
    productId: number;
    productName: string;
    currentPrice: number;
    className?: string;
}

export function PriceDropAlert({
    productId,
    productName,
    currentPrice,
    className
}: PriceDropAlertProps) {
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleToggle = async () => {
        setLoading(true);

        try {
            // In production, call API to subscribe/unsubscribe
            // await api.togglePriceAlert(productId);

            await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API call

            setIsSubscribed(!isSubscribed);

            if (!isSubscribed) {
                toast.success('Price alert enabled!', {
                    description: `We will notify you when ${productName} price drops`,
                });
            } else {
                toast.success('Price alert disabled');
            }
        } catch (error) {
            toast.error('Failed to update price alert');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Button
            variant={isSubscribed ? 'primary' : 'outline'}
            size="sm"
            onClick={handleToggle}
            disabled={loading}
            className={cn("gap-2", className)}
        >
            {isSubscribed ? (
                <>
                    <Check className="h-4 w-4" />
                    Alert Active
                </>
            ) : (
                <>
                    <Bell className="h-4 w-4" />
                    Notify Price Drop
                </>
            )}
        </Button>
    );
}
