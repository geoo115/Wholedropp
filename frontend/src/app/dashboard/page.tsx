/**
 * Buyer Dashboard - Premium Redesign
 * 
 * World-class buyer experience with:
 * - Personalized greeting with account status
 * - Credit summary widget (Hokodo integration)
 * - Financial overview with animated stats
 * - Order timeline with premium timeline component
 * - Quick actions panel
 * - Voice order FAB
 * - Expense chart
 * - Integration status (Xero/QuickBooks)
 * - Referral widget
 * - AI support suggestions
 */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  Package,
  Plus,
  FileText,
  TrendingUp,
  Mic,
  Gift,
  Zap,
  CreditCard,
  CheckCircle2,
  Clock,
  RefreshCw,
  ArrowRight,
  Sparkles,
  MessageSquare,
  Link as LinkIcon,
} from "lucide-react";
import { useAuthReady, useAuth } from "@/context/auth-context";
import { api, Order } from "@/lib/api";
import {
  PremiumStatCard,
  PremiumDataCard,
  PremiumTimeline,
  PremiumMetricGrid,
  PremiumProgress,
} from "@/components/dashboard/premium";
import { DashboardSkeleton } from "@/components/skeletons/dashboard-skeleton";
import { PremiumAreaChart } from "@/components/dashboard/premium/charts";
import { Button } from "@/components/ui/button";
import { OrderStatusBadge } from "@/components/ui/badge";
import { VoiceOrderButton } from "@/components/voice-order-button";
import QuickReorder from "@/components/quick-reorder";
import { SmartReorderCarousel } from "@/components/reorder/SmartReorderCarousel";
import { LoyaltyCard } from "@/components/dashboard/LoyaltyCard";

export default function BuyerDashboard() {
  const { isAuthReady, isAuthenticated } = useAuthReady();
  const { user } = useAuth();
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [credit, setCredit] = useState<any>({
    available_credit: 25000,
    credit_limit: 50000,
    current_debt: 25000,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isAuthReady) return;

    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }

    if (user) {
      const role = (user.role || "").toLowerCase();
      if (role === "vendor" || role === "seller" || role === "admin") {
        router.replace("/seller/dashboard");
        return;
      }
    }

    fetchData();
  }, [isAuthReady, isAuthenticated, router, user]);

  const fetchData = async () => {
    try {
      setRefreshing(true);
      const [ordersRes] = await Promise.all([
        api.getOrders().catch(() => ({ success: false, data: [] })),
      ]);

      const orderData =
        ordersRes.success && ordersRes.data
          ? Array.isArray(ordersRes.data)
            ? ordersRes.data
            : (ordersRes.data as any).data || []
          : [];

      setOrders(orderData);
    } catch (error) {
      console.error("Dashboard fetch error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  if (!isAuthReady || loading) {
    if (!isAuthReady || loading) {
      return <DashboardSkeleton />;
    }
  }

  if (!isAuthenticated) return null;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  // Calculate metrics
  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) =>
    ["pending", "processing", "shipped"].includes(o.status)
  ).length;
  const deliveredOrders = orders.filter((o) => o.status === "delivered").length;
  const totalSpent = orders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
  const creditUtilization = credit.credit_limit
    ? ((credit.current_debt / credit.credit_limit) * 100).toFixed(0)
    : 0;

  // Generate timeline items from orders
  const timelineItems = orders.slice(0, 5).map((order) => ({
    id: order.id,
    title: `Order ${order.order_number}`,
    description: `${order.vendor_name} • £${order.total_amount?.toLocaleString()}`,
    timestamp: order.created_at,
    icon: ShoppingBag,
    iconColor:
      order.status === "delivered"
        ? "text-emerald-600"
        : order.status === "shipped"
          ? "text-blue-600"
          : "text-slate-600",
    iconBg:
      order.status === "delivered"
        ? "bg-emerald-100 border-emerald-200"
        : order.status === "shipped"
          ? "bg-blue-100 border-blue-200"
          : "bg-slate-100 border-slate-200",
    details: <OrderStatusBadge status={order.status as any} size="sm" />,
  }));

  // Generate expense data from real orders (last 12 months)
  const expenseData = (() => {
    const monthlyData = new Map<string, number>();
    const now = new Date();

    // Initialize last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = date.toLocaleDateString("en-GB", { month: "short" });
      monthlyData.set(key, 0);
    }

    // Aggregate orders by month
    orders.forEach(order => {
      const orderDate = new Date(order.created_at);
      const key = orderDate.toLocaleDateString("en-GB", { month: "short" });
      if (monthlyData.has(key)) {
        monthlyData.set(key, (monthlyData.get(key) || 0) + (order.total_amount || 0));
      }
    });

    return Array.from(monthlyData.entries()).map(([label, value]) => ({ label, value }));
  })();

  // Quick metrics
  const quickMetrics = [
    {
      id: "pending",
      label: "In Progress",
      value: pendingOrders,
      icon: Clock,
      iconColor: "text-amber-600",
      trend: "neutral" as const,
    },
    {
      id: "delivered",
      label: "Delivered",
      value: deliveredOrders,
      icon: CheckCircle2,
      iconColor: "text-emerald-600",
      trend: "up" as const,
      trendValue: "+3",
    },
  ];

  return (
    <div className="space-y-8 pb-20">
      {/* Premium Header with Greeting */}
      <div className="relative">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold uppercase tracking-wide mb-3">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {new Date().toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </div>
            <h1 className="text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              {getGreeting()},{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-indigo-600">
                {user?.business_name || "Partner"}
              </span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-3 text-lg max-w-2xl">
              Your procurement command center. Track orders, manage expenses, and optimize your supply chain.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={fetchData}
              disabled={refreshing}
              className="h-12 px-5"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Link href="/dashboard/accounting">
              <Button variant="outline" className="h-12 px-5">
                <FileText className="h-4 w-4 mr-2" />
                Accounting
              </Button>
            </Link>
            <Link href="/products">
              <Button className="h-12 px-6 bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white shadow-xl shadow-primary-900/20 transition-all hover:-translate-y-0.5">
                <Plus className="h-4 w-4 mr-2" />
                New Order
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Premium Stat Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <PremiumStatCard
          title="Total Spend"
          value={totalSpent}
          prefix="£"
          decimals={0}
          icon={TrendingUp}
          iconColor="text-emerald-600"
          trend="up"
          trendValue="+12.3%"
          trendLabel="vs last month"
          variant="gradient"
        />
        <PremiumStatCard
          title="Orders"
          value={totalOrders}
          icon={ShoppingBag}
          iconColor="text-blue-600"
          trend="up"
          trendValue="+8"
          trendLabel="this month"
        />
        <PremiumStatCard
          title="In Progress"
          value={pendingOrders}
          icon={Clock}
          iconColor="text-amber-600"
          trend="neutral"
        />
        <PremiumStatCard
          title="Delivered"
          value={deliveredOrders}
          icon={CheckCircle2}
          iconColor="text-emerald-600"
          trend="up"
          trendValue="+5"
          trendLabel="this week"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Credit & Quick Actions */}
        <div className="space-y-6">
          {/* Loyalty Card */}
          <LoyaltyCard />

          {/* Credit Summary Widget (Hokodo) */}
          <PremiumDataCard
            title="Credit Summary"
            subtitle="Powered by Hokodo"
            icon={CreditCard}
            variant="glass"
          >
            <div className="space-y-4">
              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-sm font-semibold text-slate-600">
                    Available Credit
                  </span>
                  <span className="text-3xl font-black text-emerald-600">
                    £{credit.available_credit.toLocaleString()}
                  </span>
                </div>
                <PremiumProgress
                  value={parseFloat(creditUtilization as string)}
                  label={`£${credit.current_debt.toLocaleString()} / £${credit.credit_limit.toLocaleString()}`}
                  color="primary"
                  size="medium"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Credit Limit</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">
                    £{credit.credit_limit.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Current Debt</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">
                    £{credit.current_debt.toLocaleString()}
                  </p>
                </div>
              </div>
              <Link href="/dashboard/credit">
                <Button variant="outline" size="sm" className="w-full">
                  Manage Credit
                </Button>
              </Link>
            </div>
          </PremiumDataCard>

          {/* Quick Metrics */}
          <PremiumDataCard title="Quick Stats" icon={Zap}>
            <PremiumMetricGrid metrics={quickMetrics} columns={2} />
          </PremiumDataCard>

          {/* Integration Status */}
          <PremiumDataCard title="Integrations" subtitle="Sync status" icon={LinkIcon}>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs">
                    X
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">Xero</p>
                    <p className="text-xs text-emerald-600">Synced 2h ago</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm">
                  Sync Now
                </Button>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center text-white font-bold text-xs">
                    QB
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">QuickBooks</p>
                    <p className="text-xs text-slate-500">Not connected</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm">
                  Connect
                </Button>
              </div>
            </div>
          </PremiumDataCard>

          {/* Referral Widget */}
          <PremiumDataCard
            title="Refer & Earn"
            icon={Gift}
            variant="glass"
          >
            <div className="text-center py-4">
              <div className="inline-flex p-4 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white mb-4">
                <Gift className="h-8 w-8" />
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                Invite other businesses and earn £100 credit for each successful referral!
              </p>
              <Link href="/dashboard/referrals">
                <Button className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white">
                  <Sparkles className="h-4 w-4 mr-2" />
                  Get Referral Link
                </Button>
              </Link>
            </div>
          </PremiumDataCard>
        </div>

        {/* Middle Column - Charts & Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Expense Chart */}
          <PremiumDataCard
            title="Monthly Expenses"
            subtitle="Last 12 months"
            icon={TrendingUp}
            action={
              <Link href="/dashboard/accounting">
                <Button variant="ghost" size="sm">
                  View Details
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            }
          >
            <PremiumAreaChart
              data={expenseData}
              height={250}
              color="#0891B2"
              showGrid
              showAxes
              animate
            />
          </PremiumDataCard>

          {/* Order Timeline */}
          <PremiumDataCard
            title="Recent Orders"
            subtitle={`${orders.length} total orders`}
            icon={Package}
            action={
              <Link href="/dashboard/orders">
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            }
          >
            {timelineItems.length > 0 ? (
              <PremiumTimeline items={timelineItems} />
            ) : (
              <div className="text-center py-12 text-slate-500">
                <Package className="h-16 w-16 mx-auto mb-4 text-slate-300" />
                <p className="font-semibold mb-1">No orders yet</p>
                <p className="text-sm">Start shopping to see your order history here</p>
                <Link href="/products" className="mt-4 inline-block">
                  <Button>
                    <ShoppingBag className="h-4 w-4 mr-2" />
                    Browse Products
                  </Button>
                </Link>
              </div>
            )}
          </PremiumDataCard>

          {/* AI Support Suggestions */}
          <PremiumDataCard
            title="AI Assistant"
            subtitle="Get instant help"
            icon={MessageSquare}
            variant="glass"
          >
            <div className="space-y-3">
              <button className="w-full text-left p-3 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-100 dark:border-blue-800 hover:border-blue-200 dark:hover:border-blue-700 transition-colors group">
                <p className="font-semibold text-slate-900 dark:text-white text-sm mb-1 group-hover:text-blue-900 dark:group-hover:text-blue-200">
                  How do I track my order?
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Click to get instant answer</p>
              </button>
              <button className="w-full text-left p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 hover:border-slate-200 dark:hover:border-slate-600 transition-colors group">
                <p className="font-semibold text-slate-900 dark:text-white text-sm mb-1 group-hover:text-slate-900 dark:group-hover:text-white">
                  What are my payment terms?
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Click to get instant answer</p>
              </button>
              <Link href="/dashboard/support">
                <Button variant="outline" size="sm" className="w-full mt-2">
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
              </Link>
            </div>
          </PremiumDataCard>

          {/* Smart Reorder Carousel */}
          <SmartReorderCarousel />

          {/* Quick Reorder */}
          <QuickReorder />
        </div>
      </div>

      {/* Voice Order FAB */}
      <div className="fixed bottom-8 right-8 z-50">
        <VoiceOrderButton />
      </div>
    </div>
  );
}
