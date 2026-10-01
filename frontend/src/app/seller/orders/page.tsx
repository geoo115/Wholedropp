"use client";

import { formatGBP } from "@/lib/utils";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  Clock,
  Check,
  Truck,
  Package,
  AlertCircle,
  Eye,
  X,
  Phone,
  MapPin,
  Copy,
  Loader2
} from "lucide-react";
import { api, ShopOrder as Order } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: any }> = {
  pending: { label: "Pending", className: "badge-warning", icon: Clock },
  processing: { label: "Processing", className: "badge-primary", icon: Package },
  out_for_delivery: { label: "Out for Delivery", className: "bg-violet-100 dark:bg-violet-900/20 text-violet-700 dark:text-violet-400", icon: Truck },
  delivered: { label: "Delivered", className: "badge-success", icon: Check },
  cancelled: { label: "Cancelled", className: "badge-danger", icon: X },
};

function OrderStatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = config.icon;
  return (
    <span className={`badge ${config.className} inline-flex items-center gap-1`}>
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  );
}

export default function SellerOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    async function fetchOrders() {
      if (!user) return;
      setLoading(true);
      try {
        const response = await api.seller.getOrders();
        if (response.success) {
          // If no orders, API returns null data (nil slice in Go)
          setOrders((response.data || []) as any);
        } else {
          // Handle error
          console.error("Failed to fetch orders", response.error);
        }
      } catch (error) {
        console.error("Failed to fetch orders", error);
      } finally {
        setLoading(false);
      }
    }
    fetchOrders();
  }, [user]);

  const filteredOrders = (orders || []).filter(order => {
    const matchesSearch =
      order.order_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (order.customer?.name || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    try {
      const response = await api.seller.updateOrderStatus(orderId, newStatus);
      if (response.success) {
        setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus as any } : o));
      } else {
        console.error("Failed to update status", response.error);
        alert("Failed to update status: " + response.error);
      }
    } catch (error) {
      console.error("Error updating status", error);
      alert("An error occurred while updating status");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Orders</h1>
        <p className="text-slate-500 dark:text-slate-400">Manage and fulfill customer orders</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Object.entries(STATUS_CONFIG).slice(0, 4).map(([status, config]) => {
          const count = orders.filter(o => o.status === status).length;
          return (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`card p-4 text-left transition-all duration-200 ${statusFilter === status
                ? "border-primary-500 bg-primary-50 ring-2 ring-primary-500/20"
                : "hover:border-slate-300"
                }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <config.icon className={`h-4 w-4 ${statusFilter === status ? 'text-primary-600' : 'text-slate-400'}`} />
                <span className={`text-sm ${statusFilter === status ? 'text-primary-700' : 'text-slate-500'}`}>{config.label}</span>
              </div>
              <p className={`text-2xl font-bold ${statusFilter === status ? 'text-primary-700' : 'text-slate-900 dark:text-white'}`}>{count}</p>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by order ID or customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input pl-10"
            />
          </div>
          <button
            onClick={() => setStatusFilter("all")}
            className={`btn-secondary ${statusFilter === "all"
              ? "bg-primary-50 text-primary-700 border-primary-200"
              : ""
              }`}
          >
            All Orders
          </button>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.map((order) => (
          <div key={order.id} className="card overflow-hidden hover:shadow-card-hover transition-shadow duration-300">
            {/* Order Header */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-slate-900 dark:text-white">{order.order_number}</span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  {new Date(order.created_at).toLocaleString('en-GB')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/seller/orders/${order.id}`}
                  className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                >
                  <Eye className="h-5 w-5" />
                </Link>
                {order.status === "pending" && (
                  <button
                    onClick={() => handleStatusChange(order.id, "processing")}
                    className="btn-primary text-sm py-1.5 px-3"
                  >
                    Accept Order
                  </button>
                )}
                {order.status === "processing" && (
                  <button
                    onClick={() => handleStatusChange(order.id, "out_for_delivery")}
                    className="px-3 py-1.5 bg-violet-600 text-white text-sm rounded-lg hover:bg-violet-700 transition-colors"
                  >
                    Mark for Delivery
                  </button>
                )}
              </div>
            </div>

            {/* Order Content */}
            <div className="p-4 flex flex-wrap gap-6">
              {/* Customer Info */}
              <div className="min-w-[200px]">
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Customer</p>
                <p className="font-medium text-slate-900 dark:text-white">{order.user?.business_name || order.user?.owner_name || order.customer?.name || "Guest Checkout"}</p>
                {(order.user?.phone || order.customer?.phone) && (
                  <div className="flex items-center gap-1.5 text-sm text-slate-500 mt-1">
                    <Phone className="h-3.5 w-3.5" />
                    {order.user?.phone || order.customer?.phone}
                  </div>
                )}
                {(order.user?.address || order.customer?.address || order.delivery_address) && (
                  <div className="flex items-start gap-1.5 text-sm text-slate-500 mt-1">
                    <MapPin className="h-3.5 w-3.5 mt-0.5" />
                    {order.user?.address || order.customer?.address || order.delivery_address}
                  </div>
                )}
              </div>

              {/* Items */}
              <div className="flex-1 min-w-[200px]">
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Items</p>
                <div className="space-y-1">
                  {(order.items || []).slice(0, 3).map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400 truncate max-w-[180px]">
                        {item.quantity}× {item.product?.name || item.product_name || `Product #${item.product_id}`}
                      </span>
                      <span className="font-medium text-slate-900 dark:text-white ml-2">
                        {formatGBP(item.total_price)}
                      </span>
                    </div>
                  ))}
                  {(order.items || []).length > 3 && (
                    <p className="text-xs text-slate-400">+{(order.items || []).length - 3} more items</p>
                  )}
                </div>
              </div>

              {/* OTP & Total */}
              <div className="text-right">
                {order.delivery_otp && order.status !== "delivered" && (
                  <div className="mb-3">
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">Delivery OTP</p>
                    <div className="flex items-center justify-end gap-2">
                      <span className="text-2xl font-mono font-bold text-accent-600 dark:text-accent-400 bg-accent-50 dark:bg-accent-900/20 px-3 py-1 rounded-lg">
                        {order.delivery_otp}
                      </span>
                      <button className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">Total</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">{formatGBP(order.total_amount)}</p>
              </div>
            </div>
          </div>
        ))}

        {filteredOrders.length === 0 && (
          <div className="card p-12 text-center">
            <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-full w-fit mx-auto mb-4">
              <Package className="h-8 w-8 text-slate-400" />
            </div>
            <p className="text-slate-600 dark:text-slate-400 font-medium">No orders found</p>
            <p className="text-sm text-slate-500 dark:text-slate-500 mt-1">Try adjusting your filters</p>
          </div>
        )}
      </div>
    </div>
  );
}
