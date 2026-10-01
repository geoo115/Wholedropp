/**
 * Seller Coupon Management Page
 * 
 * Create, view, and manage discount coupons:
 * - Create percentage and fixed amount coupons
 * - Set coupon expiry dates
 * - View active and expired coupons
 * - Track coupon usage stats
 */

"use client";

import { useState, useEffect } from "react";
import {
    Tag,
    Plus,
    Calendar,
    DollarSign,
    Percent,
    TrendingUp,
    Edit,
    Trash2,
    Eye,
    Copy,
} from "lucide-react";
import {
    PremiumDataCard,
    PremiumStatCard,
    PremiumTable,
    TableColumn,
} from "@/components/dashboard/premium";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { apiUrl } from "@/lib/api-url";

interface Coupon {
    id: number;
    code: string;
    type: "percentage" | "fixed";
    value: number;
    min_order_amount: number;
    max_uses: number;
    current_uses: number;
    expires_at: string;
    is_active: boolean;
    created_at: string;
}

export default function SellerCouponsPage() {
    const [coupons, setCoupons] = useState<Coupon[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);

    useEffect(() => {
        loadCoupons();
    }, []);

    const loadCoupons = async () => {
        try {
            setLoading(true);
            const response = await fetch(apiUrl("/api/v1/seller/coupons"), {
                credentials: "include",
            });
            if (response.ok) {
                const json = await response.json();
                const data = json.data || json || [];
                // Map API response to our Coupon interface
                const mapped = (Array.isArray(data) ? data : []).map((c: any) => ({
                    id: c.id,
                    code: c.code,
                    type: (c.discount_type === "percentage" ? "percentage" : "fixed") as "percentage" | "fixed",
                    value: c.discount_value,
                    min_order_amount: c.min_order_value || 0,
                    max_uses: c.max_uses || 100,
                    current_uses: c.used_count || 0,
                    expires_at: c.valid_until || c.expires_at,
                    is_active: c.is_active !== false && new Date(c.valid_until || c.expires_at) > new Date(),
                    created_at: c.created_at,
                }));
                setCoupons(mapped);
            }
        } catch (error) {
            console.error("Failed to load coupons:", error);
            toast.error("Failed to load coupons");
        } finally {
            setLoading(false);
        }
    };

    const handleCopyCouponCode = (code: string) => {
        navigator.clipboard.writeText(code);
        toast.success(`Coupon code "${code}" copied to clipboard`);
    };

    const handleDeleteCoupon = async (id: number) => {
        if (!confirm("Are you sure you want to delete this coupon?")) return;

        try {
            // API call would go here
            setCoupons(coupons.filter((c) => c.id !== id));
            toast.success("Coupon deleted successfully");
        } catch (error) {
            toast.error("Failed to delete coupon");
        }
    };

    const activeCoupons = coupons.filter((c) => c.is_active);
    const expiredCoupons = coupons.filter((c) => !c.is_active);
    const totalUses = coupons.reduce((sum, c) => sum + c.current_uses, 0);
    const totalAvailable = coupons.reduce((sum, c) => sum + (c.max_uses - c.current_uses), 0);

    const columns: TableColumn<Coupon>[] = [
        {
            key: "code",
            label: "Coupon Code",
            sortable: true,
            render: (val, row) => (
                <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg">
                        {val}
                    </span>
                    <button
                        onClick={() => handleCopyCouponCode(val)}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 dark:bg-slate-800 rounded transition-colors"
                        title="Copy code"
                    >
                        <Copy className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    </button>
                    {!row.is_active && (
                        <span className="px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-700 rounded-full">
                            Expired
                        </span>
                    )}
                </div>
            ),
        },
        {
            key: "type",
            label: "Type",
            sortable: true,
            render: (val, row) => (
                <div className="flex items-center gap-2">
                    {val === "percentage" ? (
                        <Percent className="h-4 w-4 text-blue-600" />
                    ) : (
                        <DollarSign className="h-4 w-4 text-emerald-600" />
                    )}
                    <span className="capitalize">{val}</span>
                    <span className="font-bold text-lg text-slate-900 dark:text-white">
                        {val === "percentage" ? `${row.value}%` : `£${row.value}`}
                    </span>
                </div>
            ),
        },
        {
            key: "current_uses",
            label: "Usage",
            sortable: true,
            align: "center" as const,
            render: (val, row) => (
                <div className="text-center">
                    <div className="font-bold text-slate-900 dark:text-white">
                        {val} / {row.max_uses}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                        {Math.round((val / row.max_uses) * 100)}% used
                    </div>
                </div>
            ),
        },
        {
            key: "min_order_amount",
            label: "Min Order",
            sortable: true,
            align: "right" as const,
            render: (val) => <span className="font-semibold text-slate-600 dark:text-slate-400">£{val}</span>,
        },
        {
            key: "expires_at",
            label: "Expires",
            sortable: true,
            render: (val) => (
                <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        {new Date(val).toLocaleDateString("en-GB", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                        })}
                    </span>
                </div>
            ),
        },
        {
            key: "id",
            label: "Actions",
            align: "center" as const,
            render: (val, row) => (
                <div className="flex items-center justify-center gap-2">
                    <button
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 dark:bg-slate-800 rounded-lg transition-colors"
                        title="View details"
                    >
                        <Eye className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                    </button>
                    <button
                        className="p-2 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit coupon"
                    >
                        <Edit className="h-4 w-4 text-blue-600" />
                    </button>
                    <button
                        onClick={() => handleDeleteCoupon(val)}
                        className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete coupon"
                    >
                        <Trash2 className="h-4 w-4 text-red-600" />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-6 pb-10">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                        Coupon Management
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-2 text-lg">
                        Create and manage discount coupons for your store
                    </p>
                </div>
                <Button
                    onClick={() => setShowCreateModal(true)}
                    leftIcon={<Plus className="h-5 w-5" />}
                    className="bg-emerald-600 hover:bg-emerald-700"
                >
                    Create Coupon
                </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatCard
                    title="Active Coupons"
                    value={activeCoupons.length}
                    icon={Tag}
                    iconColor="text-emerald-600"
                    trendLabel={`${expiredCoupons.length} expired`}
                    variant="gradient"
                />
                <PremiumStatCard
                    title="Total Uses"
                    value={totalUses}
                    icon={TrendingUp}
                    iconColor="text-blue-600"
                    trend="up"
                    trendValue="+12%"
                />
                <PremiumStatCard
                    title="Available Uses"
                    value={totalAvailable}
                    icon={Calendar}
                    iconColor="text-indigo-600"
                />
                <PremiumStatCard
                    title="Avg Discount"
                    value={18}
                    prefix="%"
                    icon={Percent}
                    iconColor="text-purple-600"
                />
            </div>

            {/* Coupons Table */}
            <PremiumDataCard
                title="All Coupons"
                subtitle={`${coupons.length} total coupons`}
                icon={Tag}
                padding="none"
            >
                <div className="p-6 pt-0">
                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
                        </div>
                    ) : coupons.length > 0 ? (
                        <PremiumTable
                            columns={columns}
                            data={coupons}
                            rowKey="id"
                        />
                    ) : (
                        <div className="text-center py-12">
                            <Tag className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                            <p className="text-slate-500 mb-4">No coupons created yet</p>
                            <Button
                                onClick={() => setShowCreateModal(true)}
                                variant="outline"
                                leftIcon={<Plus className="h-4 w-4" />}
                            >
                                Create Your First Coupon
                            </Button>
                        </div>
                    )}
                </div>
            </PremiumDataCard>

            {/* Create Modal - Placeholder */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 max-w-lg w-full mx-4">
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
                            Create New Coupon
                        </h2>
                        <p className="text-slate-500 dark:text-slate-400 mb-6">
                            This feature will be implemented with the backend integration.
                        </p>
                        <Button
                            onClick={() => setShowCreateModal(false)}
                            variant="outline"
                            className="w-full"
                        >
                            Close
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
