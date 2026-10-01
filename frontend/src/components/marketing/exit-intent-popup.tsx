'use client';

import { useState, useEffect } from 'react';
import { X, Gift, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ExitIntentPopupProps {
    discount?: number;
    onClose?: () => void;
    onClaim?: (email: string) => void;
}

export function ExitIntentPopup({
    discount = 10,
    onClose,
    onClaim
}: ExitIntentPopupProps) {
    const [isVisible, setIsVisible] = useState(false);
    const [email, setEmail] = useState('');
    const [hasShown, setHasShown] = useState(false);

    useEffect(() => {
        // Check if already shown in this session
        const shown = sessionStorage.getItem('exit_intent_shown');
        if (shown) {
            setHasShown(true);
            return;
        }

        let lastY = 0;

        const handleMouseMove = (e: MouseEvent) => {
            const currentY = e.clientY;

            // Detect upward movement towards top of page (exit intent)
            if (currentY < 50 && lastY > currentY && !hasShown) {
                setIsVisible(true);
                setHasShown(true);
                sessionStorage.setItem('exit_intent_shown', 'true');
            }

            lastY = currentY;
        };

        // Add listener after a short delay to avoid triggering on page load
        const timeout = setTimeout(() => {
            document.addEventListener('mousemove', handleMouseMove);
        }, 3000);

        return () => {
            clearTimeout(timeout);
            document.removeEventListener('mousemove', handleMouseMove);
        };
    }, [hasShown]);

    const handleClose = () => {
        setIsVisible(false);
        onClose?.();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (email) {
            onClaim?.(email);
            handleClose();
        }
    };

    if (!isVisible) return null;

    return (
        <>
            {/* Overlay */}
            <div
                className="fixed inset-0 bg-black/50 z-50 animate-in fade-in duration-200"
                onClick={handleClose}
            />

            {/* Popup */}
            <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md animate-in zoom-in-95 duration-300">
                <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
                    {/* Close Button */}
                    <button
                        onClick={handleClose}
                        className="absolute top-4 right-4 p-2 hover:bg-slate-100 rounded-full transition-colors z-10"
                    >
                        <X className="h-5 w-5 text-slate-500" />
                    </button>

                    {/* Header with gradient */}
                    <div className="bg-gradient-to-r from-primary-500 to-primary-600 px-8 py-10 text-white text-center relative overflow-hidden">
                        {/* Decorative elements */}
                        <div className="absolute top-0 right-0 opacity-20">
                            <Sparkles className="h-32 w-32 -rotate-12" />
                        </div>
                        <div className="absolute bottom-0 left-0 opacity-20">
                            <Gift className="h-24 w-24 rotate-12" />
                        </div>

                        <div className="relative z-10">
                            <h2 className="text-3xl font-bold mb-2">Wait! Don't Go!</h2>
                            <p className="text-primary-100 text-lg">
                                Get <span className="font-bold text-white">{discount}% OFF</span> your first order
                            </p>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-8">
                        <p className="text-slate-600 text-center mb-6">
                            Join thousands of happy customers and get exclusive deals delivered to your inbox!
                        </p>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter your email"
                                    required
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                />
                            </div>

                            <Button type="submit" className="w-full" size="lg">
                                Claim {discount}% Discount
                            </Button>
                        </form>

                        <p className="text-xs text-slate-500 text-center mt-4">
                            No spam, unsubscribe anytime. By signing up, you agree to our Terms & Privacy Policy.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}

// Hook for easy usage
export function useExitIntent(options?: ExitIntentPopupProps) {
    const [isOpen, setIsOpen] = useState(false);

    return {
        isOpen,
        ExitIntentPopup: () => (
            <ExitIntentPopup
                {...options}
                onClose={() => {
                    setIsOpen(false);
                    options?.onClose?.();
                }}
            />
        ),
    };
}
