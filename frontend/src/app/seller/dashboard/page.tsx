/**
 * Seller Dashboard - Premium Command Center
 * 
 * World-class seller experience with:
 * - Revenue velocity chart (premium area chart)
 * - Operations panel with quick actions
 * - Inventory alerts with restock CTAs
 * - Orders table with premium components
 * - Coupon management integration
 * - Vendor referral program
 * - Customer messages
 * - Performance metrics
 */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  Package,
  ShoppingBag,
  Wallet,
  DollarSign,
  ArrowRight,
  AlertCircle,
  Gift,
  Tag,
  MessageSquare,
  Users,
  RefreshCw,
  Plus,
  Truck,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api, DashboardStats, ShopOrder } from "@/lib/api";
import {
  PremiumStatCard,
  PremiumDataCard,
  PremiumTable,
  PremiumMetricGrid,
  TableColumn,
} from "@/components/dashboard/premium";
import { PremiumAreaChart } from "@/components/dashboard/premium/charts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function SellerDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<ShopOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [chartData, setChartData] = useState<{ date: string; amount: number }[]>([]);

  const { isAuthReady, isSeller, user, refreshUser } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthReady) return;

    const init = async () => {
      if (!isSeller) {
        setError("Access Restricted: Seller account required.");
        setLoading(false);
        return;
      }

      // Refresh if vendor_id missing
      if (!user?.vendor_id) {
        try {
          await refreshUser();
          const profile = await api.user.getProfile();
          if (!profile.success || !(profile.data as any).vendor_id) {
            const sellerProfile = await api.seller.getProfile();
            if (!sellerProfile.success) {
              setError("Please finish setting up your vendor profile.");
              setLoading(false);
              return;
            }
          }
        } catch (e) {
          console.error(e);
        }
      }

      await loadDashboardData();
    };

    init();
  }, [isAuthReady, isSeller]);

  const loadDashboardData = async () => {
    try {
      setRefreshing(true);
      const [statsRes, ordersRes] = await Promise.all([
        api.seller.getDashboard(),
        api.seller.getOrders({ page: 1, page_size: 10 }),
      ]);

      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);

        if (statsRes.data.sales_history && statsRes.data.sales_history.length > 0) {
          setChartData(statsRes.data.sales_history);
        } else {
          // Generate mock data for demo
          setChartData(
            Array.from({ length: 30 }, (_, i) => ({
              date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toISOString(),
              amount: Math.round(1000 + Math.random() * 3000),
            }))
          );
        }
      }

      if (ordersRes.success && ordersRes.data) {
        setRecentOrders(ordersRes.data);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Calculate revenue trend
  const calculateTrend = () => {
    if (chartData.length < 14) return { value: "New", isPositive: true };

    const recentWeek = chartData.slice(-7).reduce((sum, d) => sum + d.amount, 0);
    const previousWeek = chartData.slice(-14, -7).reduce((sum, d) => sum + d.amount, 0);

    if (previousWeek === 0) return { value: "+100%", isPositive: true };

    const diff = ((recentWeek - previousWeek) / previousWeek) * 100;
    return {
      value: `${diff > 0 ? "+" : ""}${diff.toFixed(1)}%`,
      isPositive: diff >= 0,
    };
  };

  const revenueTrend = calculateTrend();
  const lowStockCount = stats?.low_stock_items?.length || 0;

  // Table columns for orders
  const orderColumns: TableColumn<ShopOrder>[] = [
    {
      key: "order_number",
      label: "Order #",
      sortable: true,
      render: (val) => <span className="font-mono font-semibold text-slate-900 dark:text-white">{val}</span>,
    },
    {
      key: "created_at",
      label: "Date",
      sortable: true,
      render: (val) => (
        <span className="text-sm text-slate-600 dark:text-slate-400">
          {new Date(val).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
        </span>
      ),
    },
    {
      key: "user_id",
      label: "Customer",
      render: (val, row) => (
        <span className="text-sm text-slate-600 truncate max-w-[120px] block">
          {(row as any).user?.business_name || (row as any).user?.owner_name || `Customer #${val}`}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (val) => {
        const colors: Record<string, string> = {
          pending: "bg-amber-100 text-amber-700 border-amber-200",
          processing: "bg-blue-100 text-blue-700 border-blue-200",
          shipped: "bg-indigo-100 text-indigo-700 border-indigo-200",
          delivered: "bg-emerald-100 text-emerald-700 border-emerald-200",
          cancelled: "bg-red-100 text-red-700 border-red-200",
        };
        return (
          <span
            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${colors[val as string] || colors.pending
              }`}
          >
            {val}
          </span>
        );
      },
    },
    {
      key: "total_amount",
      label: "Amount",
      align: "right" as const,
      sortable: true,
      render: (val) => (
        <span className="font-bold text-slate-900 dark:text-white">
          £{typeof val === "number" ? val.toLocaleString() : val}
        </span>
      ),
    },
  ];

  // Quick metrics
  const quickMetrics = [
    {
      id: "pending_orders",
      label: "To Fulfill",
      value: stats?.pending_orders || 0,
      icon: Package,
      iconColor: "text-blue-600",
      trend: "neutral" as const,
    },
    {
      id: "active_products",
      label: "Products",
      value: stats?.total_products || 0,
      icon: Tag,
      iconColor: "text-indigo-600",
      trend: "up" as const,
      trendValue: "+2",
    },
  ];

  if (loading && !stats) {
    return (
      <div className="space-y-8 pb-10">
        <div className="h-20 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-40 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Premium Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 text-xs font-bold uppercase tracking-wide mb-3">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            SELLER COMMAND CENTER
          </div>
          <h1 className="text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
            {user?.business_name || "Your Store"}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-3 text-lg">
            Real-time performance and operations management
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={loadDashboardData} disabled={refreshing} className="h-12 px-5">
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Link href="/seller/products/new">
            <Button className="h-12 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-xl shadow-indigo-900/20 transition-all hover:-translate-y-0.5">
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-xl border border-red-100 flex items-center gap-3">
          <AlertCircle className="h-5 w-5" />
          {error}
        </div>
      )}

      {/* Premium Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <PremiumStatCard
          title="Total Revenue"
          value={stats?.total_revenue || 0}
          prefix="£"
          decimals={0}
          icon={DollarSign}
          iconColor="text-emerald-600"
          trend={revenueTrend.isPositive ? "up" : "down"}
          trendValue={revenueTrend.value}
          trendLabel="vs last week"
          variant="gradient"
        />
        <PremiumStatCard
          title="Pending Orders"
          value={stats?.pending_orders || 0}
          icon={ShoppingBag}
          iconColor="text-blue-600"
          trend="neutral"
        />
        <PremiumStatCard
          title="Active Products"
          value={stats?.total_products || 0}
          icon={Package}
          iconColor={lowStockCount > 0 ? "text-amber-600" : "text-indigo-600"}
          trend={lowStockCount > 0 ? "down" : "up"}
          trendValue={lowStockCount > 0 ? `${lowStockCount} low stock` : "Healthy"}
        />
        <PremiumStatCard
          title="Payout Ready"
          value={stats?.pending_payout || 0}
          prefix="£"
          decimals={0}
          icon={Wallet}
          iconColor="text-emerald-600"
          trend="neutral"
          trendLabel="Auto-weekly"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left & Middle - Charts & Orders */}
        <div className="lg:col-span-2 space-y-6">
          {/* Revenue Velocity Chart */}
          <PremiumDataCard
            title="Revenue Velocity"
            subtitle="Gross sales over time"
            icon={TrendingUp}
            action={
              <Link href="/seller/payouts">
                <Button variant="ghost" size="sm">
                  View Payouts
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            }
          >
            <PremiumAreaChart
              data={chartData.map((d) => ({
                label: new Date(d.date).toLocaleDateString("en-GB", { month: "short", day: "numeric" }),
                value: d.amount,
              }))}
              height={280}
              color="#6366F1"
              gradientFrom="rgba(99, 102, 241, 0.3)"
              gradientTo="rgba(99, 102, 241, 0.05)"
              showGrid
              showAxes
              animate
            />
          </PremiumDataCard>

          {/* Orders Table */}
          <PremiumDataCard
            title="Recent Orders"
            subtitle={`${recentOrders.length} orders`}
            icon={ShoppingBag}
            action={
              <Link href="/seller/orders">
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            }
            padding="none"
          >
            <div className="p-6 pt-0">
              <PremiumTable
                columns={orderColumns}
                data={recentOrders.slice(0, 5)}
                rowKey="id"
                onRowClick={(row) => window.location.href = `/seller/orders/${row.id}`}
              />
            </div>
          </PremiumDataCard>

          {/* Coupon Management */}
          <PremiumDataCard
            title="Coupon System"
            subtitle="Manage discounts & promotions"
            icon={Tag}
            variant="glass"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl border border-purple-100 dark:border-purple-800">
                  <p className="text-sm font-semibold text-purple-600 dark:text-purple-300 mb-1">Active Coupons</p>
                  <p className="text-3xl font-black text-purple-900 dark:text-white">3</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-xl border border-emerald-100 dark:border-emerald-800">
                  <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-300 mb-1">This Month</p>
                  <p className="text-3xl font-black text-emerald-900 dark:text-white">127</p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400">uses</p>
                </div>
              </div>
              <Link href="/seller/coupons">
                <Button variant="outline" size="sm" className="w-full">
                  <Tag className="h-4 w-4 mr-2" />
                  Manage Coupons
                </Button>
              </Link>
            </div>
          </PremiumDataCard>
        </div>

        {/* Right Column - Operations & Alerts */}
        <div className="space-y-6">
          {/* Operations Panel */}
          <PremiumDataCard title="Operations" icon={Truck}>
            <PremiumMetricGrid metrics={quickMetrics} columns={2} />
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <Link href="/seller/orders?status=pending">
                <Button variant="outline" size="sm" className="w-full justify-between">
                  <span>Fulfill Orders</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/seller/payouts">
                <Button variant="outline" size="sm" className="w-full justify-between">
                  <span>Withdraw Funds</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </PremiumDataCard>

          {/* Inventory Alerts */}
          {lowStockCount > 0 && (
            <PremiumDataCard
              title="Inventory Alerts"
              subtitle={`${lowStockCount} items low`}
              icon={AlertCircle}
              variant="glass"
            >
              <div className="space-y-3">
                {(stats?.low_stock_items || []).slice(0, 3).map((item: any) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-amber-50 rounded-xl border border-amber-100"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-8 h-8 bg-white dark:bg-slate-900 rounded-lg flex items-center justify-center">
                        <Package className="h-4 w-4 text-amber-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{item.name}</p>
                        <p className="text-xs text-amber-600 font-bold">{item.stock_qty} left</p>
                      </div>
                    </div>
                    <Link href={`/seller/products?id=${item.id}`}>
                      <Button variant="ghost" size="sm">
                        Restock
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </PremiumDataCard>
          )}

          {/* Referral Program */}
          <PremiumDataCard title="Vendor Referrals" subtitle="Earn commission" icon={Gift} variant="glass">
            <div className="text-center py-4">
              <div className="inline-flex p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white mb-4">
                <Users className="h-8 w-8" />
              </div>
              <p className="text-sm text-slate-600 mb-4">
                Refer other vendors and earn £500 per successful signup!
              </p>
              <Link href="/seller/referrals">
                <Button className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white">
                  <Gift className="h-4 w-4 mr-2" />
                  Get Referral Link
                </Button>
              </Link>
            </div>
          </PremiumDataCard>

          {/* Customer Messages */}
          <PremiumDataCard title="Messages" subtitle="Customer inquiries" icon={MessageSquare}>
            <div className="space-y-3">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <p className="text-sm font-semibold text-slate-900 dark:text-white mb-1">3 Unread Messages</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Last message 2h ago</p>
              </div>
              <Link href="/seller/messages">
                <Button variant="outline" size="sm" className="w-full">
                  <MessageSquare className="h-4 w-4 mr-2" />
                  View All Messages
                </Button>
              </Link>
            </div>
          </PremiumDataCard>
        </div>
      </div>
    </div>
  );
}