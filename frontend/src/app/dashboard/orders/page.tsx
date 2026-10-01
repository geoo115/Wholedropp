"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Package, CheckCircle2, Clock, Truck, MapPin, Eye, RefreshCw } from "lucide-react";
import { formatGBP } from "@/lib/utils";
import { api, ShopOrder, OrderItem } from "@/lib/api";
import { useAuthReady } from "@/context/auth-context";
import { ReorderButton } from "@/components/orders/reorder-button";

const statusConfig: Record<string, { label: string; badge: string; icon: typeof Package }> = {
  pending: { label: "Pending", badge: "badge-secondary", icon: Clock },
  confirmed: { label: "Confirmed", badge: "badge-primary", icon: CheckCircle2 },
  processing: { label: "Processing", badge: "badge-primary", icon: Package },
  out_for_delivery: { label: "Out for Delivery", badge: "badge-warning", icon: Truck },
  delivered: { label: "Delivered", badge: "badge-success", icon: CheckCircle2 },
  cancelled: { label: "Cancelled", badge: "badge-danger", icon: Clock },
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const { isAuthReady, isAuthenticated } = useAuthReady();

  useEffect(() => {
    if (isAuthReady && isAuthenticated) {
      fetchOrders();
    } else if (isAuthReady && !isAuthenticated) {
      setLoading(false);
    }
  }, [isAuthReady, isAuthenticated]);

  const fetchOrders = async () => {
    try {
      const res = await api.getOrders();
      if (res.success && res.data) {
        // Handle array wrap
        setOrders(Array.isArray(res.data) ? res.data : (res.data as any).data || []);
      }
    } catch (error) {
      console.error("Failed to fetch orders:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filter orders based on selection
  const filteredOrders = orders.filter(order => {
    if (filter === "all") return true;
    if (filter === "active") return ["pending", "confirmed", "processing", "out_for_delivery"].includes(order.status);
    if (filter === "completed") return order.status === "delivered";
    if (filter === "cancelled") return order.status === "cancelled";
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">My Orders</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">Track and manage your orders</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => setFilter("all")}
          className={`badge px-4 py-2 ${filter === "all" ? "badge-primary" : "badge-secondary hover:bg-slate-200 dark:hover:bg-slate-700"}`}
        >
          All Orders ({orders.length})
        </button>
        <button
          onClick={() => setFilter("active")}
          className={`badge px-4 py-2 ${filter === "active" ? "badge-primary" : "badge-secondary hover:bg-slate-200 dark:hover:bg-slate-700"}`}
        >
          Active ({orders.filter(o => ["pending", "confirmed", "processing", "out_for_delivery"].includes(o.status)).length})
        </button>
        <button
          onClick={() => setFilter("completed")}
          className={`badge px-4 py-2 ${filter === "completed" ? "badge-primary" : "badge-secondary hover:bg-slate-200 dark:hover:bg-slate-700"}`}
        >
          Completed ({orders.filter(o => o.status === "delivered").length})
        </button>
        <button
          onClick={() => setFilter("cancelled")}
          className={`badge px-4 py-2 ${filter === "cancelled" ? "badge-primary" : "badge-secondary hover:bg-slate-200 dark:hover:bg-slate-700"}`}
        >
          Cancelled ({orders.filter(o => o.status === "cancelled").length})
        </button>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.map((order) => {
          const status = statusConfig[order.status] || statusConfig.pending;
          const StatusIcon = status.icon;

          return (
            <div key={order.id} className="card overflow-hidden">
              {/* Order Header */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${order.status === "delivered" ? "bg-accent-100 dark:bg-accent-900/20" :
                    order.status === "out_for_delivery" ? "bg-warning-100 dark:bg-warning-900/20" :
                      "bg-primary-100 dark:bg-primary-900/20"
                    }`}>
                    <StatusIcon className={`h-5 w-5 ${order.status === "delivered" ? "text-accent-600 dark:text-accent-400" :
                      order.status === "out_for_delivery" ? "text-warning-600 dark:text-warning-400" :
                        "text-primary-600 dark:text-primary-400"
                      }`} />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{order.order_number}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Placed {new Date(order.created_at).toLocaleDateString("en-GB", {
                        day: "numeric", month: "short", year: "numeric"
                      })}
                    </p>
                  </div>
                </div>
                <span className={`badge ${status.badge}`}>{status.label}</span>
              </div>

              {/* Order Content */}
              <div className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span className="text-sm text-slate-600 dark:text-slate-300">{order.vendor_name}</span>
                  </div>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {order.delivery_method === "delivery" ? "Delivery" : "Pickup"}
                  </span>
                </div>

                {/* Items */}
                <div className="space-y-2 mb-4">
                  {(order.items || []).map((item: OrderItem, i: number) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">
                        {item.quantity}x {item.product?.name || item.product_name || "Product"}
                      </span>
                      <span className="font-medium text-slate-900 dark:text-white">
                        {formatGBP(item.quantity * item.unit_price)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Total</p>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">{formatGBP(order.total_amount)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {order.status === "delivered" && (
                      <>
                        <ReorderButton
                          orderId={order.id}
                          orderItems={order.items?.map(item => ({
                            product_id: item.product?.id || 0,
                            quantity: item.quantity,
                            product: item.product
                          }))}
                          variant="text"
                        />
                        <Link
                          href={`/dashboard/refunds/new?order=${order.id}`}
                          className="btn-outline btn-sm"
                        >
                          Request Refund
                        </Link>
                      </>
                    )}
                    <Link
                      href={`/dashboard/orders/${order.id}`}
                      className="btn-primary btn-sm"
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredOrders.length === 0 && (
        <div className="card p-12 text-center">
          <Package className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
            {filter === "all" ? "No orders yet" : `No ${filter} orders`}
          </h3>
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            {filter === "all" ? "Start shopping to see your orders here" : "No orders match this filter"}
          </p>
          {filter === "all" && (
            <Link href="/products" className="btn-primary">
              Browse Products
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
