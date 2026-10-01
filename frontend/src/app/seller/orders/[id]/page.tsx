"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
    ArrowLeft,
    Package,
    User,
    MapPin,
    Phone,
    Mail,
    Clock,
    Truck,
    CheckCircle2,
    XCircle,
    AlertCircle,
    Printer,
    MessageCircle,
    Edit,
    DollarSign,
    Calendar,
    CreditCard,
    FileText,
    ChevronRight,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatGBP } from "@/lib/utils";
import { api } from "@/lib/api";
import { toast } from "sonner";

interface OrderItem {
    id: number;
    product_id: number;
    product_name: string;
    product_image?: string;
    quantity: number;
    unit_price: number;
    total_price: number;
}

interface Order {
    id: number;
    order_number: string;
    status: string;
    subtotal: number;
    delivery_fee: number;
    total_amount: number;
    vat_amount?: number;
    payment_method: string;
    payment_status: string;
    delivery_method: string;
    delivery_address?: string;
    notes?: string;
    created_at: string;
    updated_at: string;
    user_id: number;
    user_name?: string;
    user_email?: string;
    user_phone?: string;
    items?: OrderItem[];
}

const statusConfig: Record<string, { label: string; color: string; icon: any; bg: string }> = {
    pending: { label: "Pending", color: "text-amber-600", icon: Clock, bg: "bg-amber-50" },
    confirmed: { label: "Confirmed", color: "text-blue-600", icon: CheckCircle2, bg: "bg-blue-50" },
    processing: { label: "Processing", color: "text-purple-600", icon: Package, bg: "bg-purple-50" },
    shipped: { label: "Shipped", color: "text-indigo-600", icon: Truck, bg: "bg-indigo-50" },
    delivered: { label: "Delivered", color: "text-emerald-600", icon: CheckCircle2, bg: "bg-emerald-50" },
    cancelled: { label: "Cancelled", color: "text-red-600", icon: XCircle, bg: "bg-red-50" },
};

export default function SellerOrderDetailPage() {
    const params = useParams();
    const router = useRouter();
    const orderId = params.id as string;

    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    useEffect(() => {
        fetchOrder();
    }, [orderId]);

    const fetchOrder = async () => {
        try {
            setLoading(true);
            const response = await api.seller.getOrder(parseInt(orderId));
            if (response.success && response.data) {
                // Map the API response to our Order interface
                const orderData = response.data as any;
                setOrder({
                    ...orderData,
                    user_name: orderData.user?.business_name || orderData.user?.owner_name,
                    user_email: orderData.user?.email,
                    user_phone: orderData.user?.phone,
                    items: orderData.items?.map((item: any) => ({
                        ...item,
                        product_name: item.product?.name || item.product_name || `Product #${item.product_id}`,
                        product_image: item.product?.image_url || item.product_image || null,
                    })) || [],
                });
            } else {
                toast.error("Order not found");
                router.push("/seller/orders");
            }
        } catch (error) {
            console.error("Failed to fetch order:", error);
            toast.error("Failed to load order details");
        } finally {
            setLoading(false);
        }
    };

    const updateOrderStatus = async (newStatus: string) => {
        if (!order) return;

        try {
            setUpdating(true);
            const response = await api.seller.updateOrderStatus(order.id, newStatus);

            if (response.success) {
                setOrder({ ...order, status: newStatus });
                toast.success(`Order status updated to ${newStatus}`);
            } else {
                toast.error(response.error || "Failed to update status");
            }
        } catch (error) {
            toast.error("Failed to update order status");
        } finally {
            setUpdating(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                    <Loader2 className="h-10 w-10 animate-spin text-primary-600 mx-auto mb-4" />
                    <p className="text-slate-500">Loading order details...</p>
                </div>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="text-center py-16">
                <AlertCircle className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-slate-900 mb-2">Order Not Found</h2>
                <p className="text-slate-500 mb-6">This order doesn't exist or you don't have access to it.</p>
                <Link href="/seller/orders">
                    <Button variant="primary">Back to Orders</Button>
                </Link>
            </div>
        );
    }

    const status = statusConfig[order.status] || statusConfig.pending;
    const StatusIcon = status.icon;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Link href="/seller/orders">
                        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                            Back
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Order #{order.order_number}</h1>
                        <p className="text-sm text-slate-500">
                            Placed on {new Date(order.created_at).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                            })}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <Button variant="outline" size="sm" leftIcon={<Printer className="h-4 w-4" />}>
                        Print
                    </Button>
                    <Button variant="outline" size="sm" leftIcon={<MessageCircle className="h-4 w-4" />}>
                        Message
                    </Button>
                </div>
            </div>

            {/* Status Banner */}
            <div className={`rounded-2xl p-6 ${status.bg} border border-slate-200`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl ${status.bg} flex items-center justify-center`}>
                            <StatusIcon className={`h-6 w-6 ${status.color}`} />
                        </div>
                        <div>
                            <p className="text-sm text-slate-500">Current Status</p>
                            <p className={`text-xl font-bold ${status.color}`}>{status.label}</p>
                        </div>
                    </div>

                    {/* Status Actions */}
                    {order.status !== "delivered" && order.status !== "cancelled" && (
                        <div className="flex flex-wrap gap-2">
                            {order.status === "pending" && (
                                <Button
                                    size="sm"
                                    onClick={() => updateOrderStatus("confirmed")}
                                    disabled={updating}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    {updating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                                    Confirm Order
                                </Button>
                            )}
                            {order.status === "confirmed" && (
                                <Button
                                    size="sm"
                                    onClick={() => updateOrderStatus("processing")}
                                    disabled={updating}
                                    className="bg-purple-600 hover:bg-purple-700"
                                >
                                    Start Processing
                                </Button>
                            )}
                            {order.status === "processing" && (
                                <Button
                                    size="sm"
                                    onClick={() => updateOrderStatus("out_for_delivery")}
                                    disabled={updating}
                                    className="bg-indigo-600 hover:bg-indigo-700"
                                >
                                    Ready for Driver
                                </Button>
                            )}
                            {["pending", "confirmed", "processing"].includes(order.status) && (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => updateOrderStatus("cancelled")}
                                    disabled={updating}
                                    className="text-red-600 border-red-200 hover:bg-red-50"
                                >
                                    Cancel Order
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                {/* Order Items */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="card">
                        <div className="p-5 border-b border-slate-100">
                            <h2 className="font-bold text-slate-900">Order Items</h2>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {order.items && order.items.length > 0 ? (
                                order.items.map((item) => (
                                    <div key={item.id} className="p-5 flex items-center gap-4">
                                        <div className="w-16 h-16 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0">
                                            {item.product_image ? (
                                                <img
                                                    src={item.product_image}
                                                    alt={item.product_name}
                                                    className="w-full h-full object-cover rounded-xl"
                                                />
                                            ) : (
                                                <Package className="h-8 w-8 text-slate-300" />
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-slate-900 truncate">{item.product_name}</p>
                                            <p className="text-sm text-slate-500">
                                                {formatGBP(item.unit_price)} × {item.quantity}
                                            </p>
                                        </div>
                                        <p className="font-bold text-slate-900">{formatGBP(item.total_price)}</p>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center text-slate-500">
                                    <Package className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                                    <p>No items found for this order</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Order Notes */}
                    {order.notes && (
                        <div className="card p-5">
                            <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                                <FileText className="h-4 w-4 text-slate-400" />
                                Order Notes
                            </h3>
                            <p className="text-slate-600">{order.notes}</p>
                        </div>
                    )}
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    {/* Customer Info */}
                    <div className="card p-5">
                        <h3 className="font-semibold text-slate-900 mb-4">Customer Details</h3>
                        <div className="space-y-3">
                            <div className="flex items-center gap-3">
                                <User className="h-4 w-4 text-slate-400" />
                                <span className="text-slate-700">{order.user_name || "Customer"}</span>
                            </div>
                            {order.user_email && (
                                <div className="flex items-center gap-3">
                                    <Mail className="h-4 w-4 text-slate-400" />
                                    <a href={`mailto:${order.user_email}`} className="text-primary-600 hover:underline">
                                        {order.user_email}
                                    </a>
                                </div>
                            )}
                            {order.user_phone && (
                                <div className="flex items-center gap-3">
                                    <Phone className="h-4 w-4 text-slate-400" />
                                    <a href={`tel:${order.user_phone}`} className="text-primary-600 hover:underline">
                                        {order.user_phone}
                                    </a>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Delivery Info */}
                    <div className="card p-5">
                        <h3 className="font-semibold text-slate-900 mb-4">Delivery</h3>
                        <div className="space-y-3">
                            <div className="flex items-start gap-3">
                                <Truck className="h-4 w-4 text-slate-400 mt-0.5" />
                                <span className="text-slate-700 capitalize">{order.delivery_method}</span>
                            </div>
                            {order.delivery_address && (
                                <div className="flex items-start gap-3">
                                    <MapPin className="h-4 w-4 text-slate-400 mt-0.5" />
                                    <span className="text-slate-700">{order.delivery_address}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Payment Summary */}
                    <div className="card p-5">
                        <h3 className="font-semibold text-slate-900 mb-4">Payment Summary</h3>
                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Subtotal</span>
                                <span className="text-slate-700">{formatGBP(order.subtotal)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Delivery Fee</span>
                                <span className="text-slate-700">{formatGBP(order.delivery_fee)}</span>
                            </div>
                            {order.vat_amount && order.vat_amount > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-slate-500">VAT</span>
                                    <span className="text-slate-700">{formatGBP(order.vat_amount)}</span>
                                </div>
                            )}
                            <div className="border-t border-slate-100 pt-3 flex justify-between">
                                <span className="font-bold text-slate-900">Total</span>
                                <span className="font-bold text-slate-900 text-lg">{formatGBP(order.total_amount)}</span>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-slate-100">
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-slate-500">Payment Method</span>
                                <Badge variant="secondary" className="capitalize">{order.payment_method}</Badge>
                            </div>
                            <div className="flex items-center justify-between mt-2">
                                <span className="text-sm text-slate-500">Payment Status</span>
                                <Badge
                                    variant={order.payment_status === "paid" ? "success" : "warning"}
                                    className="capitalize"
                                >
                                    {order.payment_status}
                                </Badge>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
