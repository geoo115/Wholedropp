"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MapPin, CheckCircle2, XCircle, Loader2, ArrowLeft, User, Clock } from "lucide-react";
import { api, ShopOrder } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import { toast } from "sonner";
import dynamic from "next/dynamic";

const DetailMap = dynamic(() => import("@/components/driver/detail-map"), {
    ssr: false,
    loading: () => <div className="h-full w-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">Loading Map...</div>,
});


// Mock geocoding function - in a real app, use a service like MapTiler Geocoding
const getCoordinates = (address: string | undefined): [number, number] => {
    // Simple mock: return a fixed location for demonstration
    return [51.505, -0.09];
};



export default function DriverDeliveryDetailsClient({ id }: { id: string }) {
    const router = useRouter();
    const orderId = parseInt(id);

    const [order, setOrder] = useState<ShopOrder | null>(null);
    const [loading, setLoading] = useState(true);
    const [otp, setOtp] = useState("");
    const [reason, setReason] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showOtpModal, setShowOtpModal] = useState(false);
    const [showFailModal, setShowFailModal] = useState(false);
    const [deliveryPosition, setDeliveryPosition] = useState<[number, number]>([51.505, -0.09]);

    useEffect(() => {
        const loadOrderDetails = async () => {
            setLoading(true);
            try {
                const res = await api.getOrder(orderId);
                if (res.success && res.data) {
                    setOrder(res.data);
                    setDeliveryPosition(getCoordinates(res.data.delivery_address));
                } else {
                    toast.error("Failed to load order details.");
                    router.push("/driver/dashboard");
                }
            } catch (err) {
                console.error("Error loading order details:", err);
                toast.error("Error loading order details.");
                router.push("/driver/dashboard");
            } finally {
                setLoading(false);
            }
        };

        if (orderId) {
            loadOrderDetails();
        }
    }, [orderId, router]);

    const handleCompleteDelivery = async () => {
        if (!otp) {
            toast.error("Please enter OTP.");
            return;
        }
        setIsSubmitting(true);
        try {
            const res = await api.driver.completeDelivery(orderId, { otp });
            if (res.success) {
                toast.success("Delivery completed successfully!");
                router.push("/driver/dashboard");
            } else {
                toast.error(`Failed to complete delivery: ${res.error}`);
            }
        } catch (err) {
            console.error("Error completing delivery:", err);
            toast.error("An unexpected error occurred.");
        } finally {
            setIsSubmitting(false);
            setShowOtpModal(false);
        }
    };

    const handleFailDelivery = async () => {
        if (!reason) {
            toast.error("Please provide a reason for failing delivery.");
            return;
        }
        setIsSubmitting(true);
        try {
            const res = await api.driver.failDelivery(orderId, reason);
            if (res.success) {
                toast.success("Delivery marked as failed.");
                router.push("/driver/dashboard");
            } else {
                toast.error(`Failed to mark delivery as failed: ${res.error}`);
            }
        } catch (err) {
            console.error("Error failing delivery:", err);
            toast.error("An unexpected error occurred.");
        } finally {
            setIsSubmitting(false);
            setShowFailModal(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-100 dark:bg-slate-800 p-6 flex items-center justify-center">
                <Loader2 className="h-10 w-10 animate-spin text-primary-500" />
            </div>
        );
    }

    if (!order) {
        return (
            <div className="min-h-screen bg-slate-100 dark:bg-slate-800 p-6 text-center">
                <p className="text-slate-700 dark:text-slate-300">Order not found.</p>
                <Link href="/driver/dashboard" className="btn btn-primary mt-4">
                    Go to Dashboard
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-800 pb-20">
            {/* Header */}
            <div className="bg-slate-900 text-white p-6 pb-4">
                <div className="flex items-center mb-4">
                    <button onClick={() => router.back()} className="btn btn-ghost btn-circle text-white">
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                    <h1 className="text-xl font-bold ml-2">Delivery #{order.order_number}</h1>
                </div>
            </div>

            <div className="px-4 -mt-4 space-y-4">
                {/* Order Status */}
                <div className="bg-white dark:bg-slate-900 rounded-xl p-5 shadow-sm border border-slate-200 dark:border-slate-800 dark:border-slate-800">
                    <p className="text-sm text-slate-500 mb-1">Status:</p>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${order.status === "out_for_delivery" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                        {order.status === "out_for_delivery" ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                        {order.status.replace(/_/g, " ").toUpperCase()}
                    </span>
                </div>

                {/* Delivery Address */}
                <div className="bg-white dark:bg-slate-900 rounded-xl p-5 shadow-sm border border-slate-200 dark:border-slate-800 dark:border-slate-800">
                    <p className="text-sm text-slate-500 mb-1">Deliver To:</p>
                    <div className="flex items-start gap-3">
                        <div className="mt-1 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                            <User className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                        </div>
                        <div>
                            <p className="font-semibold text-slate-900 dark:text-white">Customer</p>
                            <p className="text-sm text-slate-600 dark:text-slate-400">{order.delivery_address || "No address provided"}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{order.delivery_notes || "No delivery notes"}</p>
                        </div>
                    </div>
                    <div className="mt-4 h-48 rounded-lg overflow-hidden">
                        <DetailMap position={deliveryPosition} />
                    </div>
                </div>

                {/* Order Items Summary */}
                <div className="bg-white dark:bg-slate-900 rounded-xl p-5 shadow-sm border border-slate-200 dark:border-slate-800 dark:border-slate-800">
                    <p className="text-sm text-slate-500 mb-2">Order Summary ({order.items?.length || 0} items):</p>
                    <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                        {order.items?.map((item) => (
                            <li key={item.id} className="flex justify-between">
                                <span>{item.quantity} x {item.product?.name || "Product"}</span>
                                <span>{formatGBP(item.total_price)}</span>
                            </li>
                        ))}
                    </ul>
                    <div className="flex justify-between font-bold text-slate-900 mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 dark:border-slate-800">
                        <span>Total:</span>
                        <span>{formatGBP(order.total_amount)}</span>
                    </div>
                </div>

                {/* Actions */}
                {order.status === "out_for_delivery" && (
                    <div className="flex flex-col gap-3">
                        <button className="btn btn-primary btn-lg" onClick={() => setShowOtpModal(true)}>
                            <CheckCircle2 className="h-5 w-5 mr-2" />
                            Complete Delivery
                        </button>
                        <button className="btn btn-error btn-lg" onClick={() => setShowFailModal(true)}>
                            <XCircle className="h-5 w-5 mr-2" />
                            Fail Delivery
                        </button>
                    </div>
                )}
            </div>

            {/* OTP Modal */}
            {showOtpModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-lg shadow-xl w-80">
                        <h3 className="text-lg font-bold mb-4">Enter OTP</h3>
                        <p className="text-sm text-slate-600 mb-4">Please ask the customer for the delivery OTP.</p>
                        <input
                            type="text"
                            className="input input-bordered w-full mb-4"
                            placeholder="e.g., 123456"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            disabled={isSubmitting}
                        />
                        <div className="flex justify-end gap-2">
                            <button className="btn btn-ghost" onClick={() => setShowOtpModal(false)} disabled={isSubmitting}>
                                Cancel
                            </button>
                            <button className="btn btn-primary" onClick={handleCompleteDelivery} disabled={isSubmitting}>
                                {isSubmitting ? <Loader2 className="animate-spin h-5 w-5" /> : "Submit OTP"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Fail Delivery Modal */}
            {showFailModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-lg shadow-xl w-80">
                        <h3 className="text-lg font-bold mb-4">Fail Delivery</h3>
                        <p className="text-sm text-slate-600 mb-4">Please provide a reason for failing this delivery.</p>
                        <textarea
                            className="textarea textarea-bordered w-full mb-4"
                            placeholder="e.g., Customer not available, wrong address"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            disabled={isSubmitting}
                        />
                        <div className="flex justify-end gap-2">
                            <button className="btn btn-ghost" onClick={() => setShowFailModal(false)} disabled={isSubmitting}>
                                Cancel
                            </button>
                            <button className="btn btn-error" onClick={handleFailDelivery} disabled={isSubmitting}>
                                {isSubmitting ? <Loader2 className="animate-spin h-5 w-5" /> : "Confirm Fail"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
