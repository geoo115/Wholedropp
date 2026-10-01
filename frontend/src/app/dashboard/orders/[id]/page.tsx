"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  CreditCard,
  Truck,
  CheckCircle2,
  Package,
  Clock,
  AlertCircle
} from "lucide-react";
import { api, ShopOrder } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import { ChatDialog } from "@/components/chat-dialog";
import { OrderTracking } from "@/components/orders/order-tracking";
import { ReorderButton } from "@/components/orders/reorder-button";

export default function OrderDetailsPage() {
  const params = useParams();
  const [order, setOrder] = useState<ShopOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchOrder() {
      if (params.id) {
        try {
          const res = await api.getOrder(Number(params.id));
          if (res.success && res.data) {
            setOrder(res.data);
          }
        } catch (err) {
          console.error(err);
        } finally {
          setLoading(false);
        }
      }
    }
    fetchOrder();
  }, [params.id]);

  if (loading) return <div className="p-8 text-center">Loading order...</div>;
  if (!order) return <div className="p-8 text-center">Order not found</div>;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "delivered": return "text-emerald-600 bg-emerald-50 border-emerald-200";
      case "cancelled": return "text-red-600 bg-red-50 border-red-200";
      case "processing": return "text-blue-600 bg-blue-50 border-blue-200";
      default: return "text-amber-600 bg-amber-50 border-amber-200";
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link href="/dashboard/orders" className="inline-flex items-center text-slate-500 hover:text-primary-600 transition-colors mb-4">
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back to Orders
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Order #{order.order_number}</h1>
          <p className="text-slate-500">Placed on {new Date(order.created_at).toLocaleDateString()}</p>
        </div>
        <div className="flex items-center gap-3">
          <ReorderButton
            orderId={order.id}
            orderItems={order.items?.map(item => ({
              product_id: item.product?.id || 0,
              quantity: item.quantity,
              product: item.product
            }))}
            size="sm"
          />
          <div className={`px-4 py-2 rounded-full border text-sm font-medium w-fit ${getStatusColor(order.status)}`}>
            {order.status.charAt(0).toUpperCase() + order.status.slice(1).replace(/_/g, " ")}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Left Column - Order Info */}
        <div className="md:col-span-2 space-y-6">
          {/* Items */}
          <div className="card overflow-hidden">
            <div className="p-4 bg-slate-50/50 border-b border-slate-100 font-medium text-slate-900">
              Items
            </div>
            <div className="divide-y divide-slate-100">
              {order.items?.map((item) => (
                <div key={item.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                      <Package className="h-6 w-6 text-slate-400" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{item.product?.name || "Product"}</p>
                      <p className="text-sm text-slate-500">{item.quantity} x {formatGBP(item.unit_price)}</p>
                    </div>
                  </div>
                  <p className="font-medium text-slate-900">{formatGBP(item.total_price)}</p>
                </div>
              ))}
            </div>
            <div className="p-4 bg-slate-50/50 border-t border-slate-100 space-y-2">
              <div className="flex justify-between text-sm text-slate-600">
                <span>Subtotal</span>
                <span>{formatGBP(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-slate-600">
                <span>Delivery Fee</span>
                <span>{formatGBP(order.delivery_fee)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg text-slate-900 pt-2 border-t border-slate-200">
                <span>Total</span>
                <span>{formatGBP(order.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* Enhanced Delivery Tracker */}
          <OrderTracking
            orderId={order.id}
            status={order.status}
            createdAt={order.created_at}
            confirmedAt={undefined}
            shippedAt={undefined}
            deliveredAt={order.status === 'delivered' ? order.created_at : undefined}
            estimatedDelivery={undefined}
            driverName={order.status === 'out_for_delivery' ? "John D." : undefined}
            driverPhone={order.status === 'out_for_delivery' ? "+44 7700 900xxx" : undefined}
            driverLocation={order.status === 'out_for_delivery' ? {
              latitude: 51.5074,
              longitude: -0.1278,
              lastUpdated: new Date().toISOString()
            } : undefined}
            deliveryAddress={order.delivery_address || undefined}
            variant="full"
          />
        </div>

        {/* Right Column - Actions & Info */}
        <div className="space-y-6">
          {/* Vendor Card */}
          <div className="card p-6">
            <h3 className="font-bold text-slate-900 mb-4">Vendor</h3>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-700 font-bold">
                V
              </div>
              <div>
                <p className="font-medium text-slate-900">Vendor #{order.vendor_id}</p>
                <p className="text-sm text-slate-500">Verified Supplier</p>
              </div>
            </div>

            <ChatDialog
              partnerId={order.vendor_id}
              partnerName={`Vendor #${order.vendor_id}`}
              orderId={order.id}
            />
          </div>

          {/* Delivery Details */}
          <div className="card p-6 space-y-4">
            <h3 className="font-bold text-slate-900">Delivery Details</h3>
            <div className="flex gap-3">
              <MapPin className="h-5 w-5 text-slate-400 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">Delivery Address</p>
                <p className="text-sm text-slate-500">{order.delivery_address || "No address provided"}</p>
              </div>
            </div>
            {order.delivery_notes && (
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-slate-400 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Notes</p>
                  <p className="text-sm text-slate-500">{order.delivery_notes}</p>
                </div>
              </div>
            )}
          </div>

          {/* Payment Info */}
          <div className="card p-6">
            <h3 className="font-bold text-slate-900 mb-4">Payment</h3>
            <div className="flex items-center gap-3 mb-2">
              <CreditCard className="h-5 w-5 text-slate-400" />
              <span className="text-sm text-slate-700 font-medium capitalize">{order.payment_method.replace(/_/g, " ")}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className={`w-2 h-2 rounded-full ${order.payment_status === "paid" ? "bg-emerald-500" : "bg-amber-500"}`} />
              <span className="text-slate-500 capitalize">{order.payment_status}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
