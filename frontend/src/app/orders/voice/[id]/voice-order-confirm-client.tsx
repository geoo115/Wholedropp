"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export default function VoiceOrderConfirmClient({ id }: { id: string }) {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [voiceOrder, setVoiceOrder] = useState<any>(null);

    useEffect(() => {
        loadVoiceOrder();
        const interval = setInterval(loadVoiceOrder, 2000);
        return () => clearInterval(interval);
    }, []);

    const loadVoiceOrder = async () => {
        try {
            const response = await fetch(`/api/v1/orders/voice/${id}`, {
                credentials: 'include'
            });
            const data = await response.json();

            if (data.success) {
                setVoiceOrder(data.data);
                if (data.data.status === 'ready' || data.data.status === 'failed') {
                    setLoading(false);
                }
            }
        } catch (err) {
            console.error(err);
        }
    };

    const confirmOrder = async () => {
        try {
            const response = await fetch(`/api/v1/orders/voice/${id}/confirm`, {
                method: 'POST',
                credentials: 'include',
            });

            const data = await response.json();

            if (data.success) {
                toast.success("Order confirmed!");
                router.push('/dashboard/orders');
            } else {
                toast.error(data.error || "Failed to confirm order");
            }
        } catch (err) {
            toast.error("Failed to confirm order");
        }
    };

    if (loading || !voiceOrder) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen p-6">
                <Loader2 className="h-12 w-12 animate-spin text-primary-600 mb-4" />
                <p className="text-lg font-semibold text-slate-900">Processing your voice order...</p>
                <p className="text-sm text-slate-600 mt-1">This usually takes 3-5 seconds</p>
                <div className="mt-6 flex gap-2">
                    <div className="w-2 h-2 bg-primary-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-primary-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-primary-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
            </div>
        );
    }

    if (voiceOrder.status === 'failed') {
        return (
            <div className="max-w-2xl mx-auto p-6">
                <div className="card p-8 text-center">
                    <AlertCircle className="h-16 w-16 text-red-600 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-slate-900 mb-2">Failed to Process Voice Order</h2>
                    <p className="text-slate-600 mb-6">{voiceOrder.error_message || "Unknown error occurred"}</p>
                    <div className="flex gap-3 justify-center">
                        <button onClick={() => router.push('/dashboard')} className="btn-secondary">
                            Go to Dashboard
                        </button>
                        <button onClick={() => router.back()} className="btn-primary">
                            Try Again
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const intent = voiceOrder.parsed_intent ? JSON.parse(voiceOrder.parsed_intent) : null;

    if (!intent || !intent.items || intent.items.length === 0) {
        return (
            <div className="max-w-2xl mx-auto p-6">
                <div className="card p-8 text-center">
                    <AlertCircle className="h-16 w-16 text-yellow-600 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-slate-900 mb-2">No Items Detected</h2>
                    <p className="text-slate-600 mb-2">We couldn't detect any products in your voice order.</p>
                    <div className="bg-slate-100 rounded-lg p-4 my-4">
                        <p className="text-sm text-slate-600 mb-1">You said:</p>
                        <p className="text-lg italic">"{voiceOrder.transcription}"</p>
                    </div>
                    <button onClick={() => router.back()} className="btn-primary">
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto p-6">
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Confirm Your Order</h1>

            <div className="bg-gradient-to-r from-primary-50 to-blue-50 rounded-lg p-4 mb-6 border border-primary-200">
                <p className="text-sm text-slate-600 mb-1 font-medium">You said:</p>
                <p className="text-lg italic text-slate-900">"{voiceOrder.transcription}"</p>
            </div>

            <div className="space-y-4 mb-6">
                {intent.items.map((item: any, idx: number) => (
                    <div key={idx} className="card p-5 hover:shadow-lg transition-shadow">
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <p className="font-semibold text-lg text-slate-900">{item.product}</p>
                                <p className="text-slate-600 mt-1">
                                    Quantity: <span className="font-semibold">{item.quantity}</span> {item.unit}
                                </p>
                                {item.vendor && (
                                    <p className="text-sm text-slate-500 mt-1">
                                        Vendor: <span className="font-medium">{item.vendor}</span>
                                    </p>
                                )}
                            </div>
                            <div className="flex items-center gap-2 ml-4">
                                <Check className="h-5 w-5 text-green-600" />
                                <span className="text-sm text-slate-600 font-medium">
                                    {Math.round(item.confidence * 100)}%
                                </span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {intent.ambiguous && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                    <p className="text-sm text-yellow-800">
                        ⚠️ Some items may need clarification. Please review before confirming.
                    </p>
                </div>
            )}

            <div className="flex gap-3">
                <button
                    onClick={() => router.back()}
                    className="flex-1 px-6 py-3 border-2 border-slate-300 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
                >
                    Cancel
                </button>
                <button
                    onClick={confirmOrder}
                    className="flex-1 px-6 py-3 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition-colors"
                >
                    Confirm Order
                </button>
            </div>
        </div>
    );
}
