"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, ShieldCheck, Truck, Store, User as UserIcon, Edit2, Save, X, CreditCard, ShoppingBag } from "lucide-react";
import { Badge, UserStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatGBP } from "@/lib/utils";
import { apiUrl } from "@/lib/api-url";

interface UserDetail {
    id: number;
    email: string;
    phone: string;
    business_name: string;
    owner_name: string;
    role: string;
    verification_status: string;
    credit_limit: number;
    credit_used: number;
    credit_available: number;
    is_admin: boolean;
    delivery_address: string;
    created_at: string;
    updated_at: string;
    last_login_at?: string;
    total_orders: number;
    total_spent: number;
    average_order_value: number;
}

interface Order {
    id: number;
    order_number: string;
    vendor_name: string;
    status: string;
    payment_status: string;
    total_amount: number;
    created_at: string;
}

export default function UserDetailPage() {
    const params = useParams();
    const router = useRouter();
    const userId = parseInt(params.id as string);

    const [user, setUser] = useState<UserDetail | null>(null);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);

    // Edit form state
    const [editForm, setEditForm] = useState({
        business_name: "",
        owner_name: "",
        phone: "",
        delivery_address: "",
        verification_status: "",
    });

    useEffect(() => {
        loadUser();
        loadOrders();
    }, [userId]);

    const loadUser = async () => {
        try {
            setLoading(true);
            const response = await fetch(apiUrl(`/api/v1/admin/users/${userId}`), {
                credentials: "include",
            });

            if (response.ok) {
                const data = await response.json();
                setUser(data);
                setEditForm({
                    business_name: data.business_name || "",
                    owner_name: data.owner_name || "",
                    phone: data.phone || "",
                    delivery_address: data.delivery_address || "",
                    verification_status: data.verification_status || "",
                });
            } else {
                toast.error("User not found");
                router.push("/admin/customers");
            }
        } catch (err) {
            console.error("Failed to load user:", err);
            toast.error("Failed to load user");
        } finally {
            setLoading(false);
        }
    };

    const loadOrders = async () => {
        try {
            const response = await fetch(apiUrl(`/api/v1/admin/users/${userId}/orders?limit=10`), {
                credentials: "include",
            });
            if (response.ok) {
                const data = await response.json();
                setOrders(data || []);
            }
        } catch (err) {
            console.error("Failed to load orders:", err);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const response = await fetch(apiUrl(`/api/v1/admin/users/${userId}`), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(editForm),
            });

            if (response.ok) {
                await loadUser();
                setEditing(false);
                toast.success("User updated successfully");
            } else {
                toast.error("Failed to update user");
            }
        } catch (err) {
            console.error("Failed to update user:", err);
            toast.error("Failed to update user");
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateCreditLimit = async () => {
        const newLimit = prompt("Enter new credit limit (£):", user?.credit_limit.toString());
        if (!newLimit) return;

        try {
            const response = await fetch(apiUrl(`/api/v1/admin/users/${userId}/credit-limit`), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ credit_limit: parseFloat(newLimit) }),
            });

            if (response.ok) {
                await loadUser();
                toast.success("Credit limit updated");
            } else {
                toast.error("Failed to update credit limit");
            }
        } catch (err) {
            console.error("Failed to update credit limit:", err);
            toast.error("Failed to update credit limit");
        }
    };

    const handleUpdateStatus = async (newStatus: string) => {
        try {
            const response = await fetch(apiUrl(`/api/v1/admin/users/${userId}/status`), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ status: newStatus }),
            });

            if (response.ok) {
                await loadUser();
                toast.success("Status updated");
            } else {
                toast.error("Failed to update status");
            }
        } catch (err) {
            console.error("Failed to update status:", err);
            toast.error("Failed to update status");
        }
    };

    const getRoleBadge = (role: string) => {
        const config: Record<string, { variant: "primary" | "info" | "warning" | "default"; icon: typeof UserIcon; label: string }> = {
            admin: { variant: "primary", icon: ShieldCheck, label: "Admin" },
            driver: { variant: "warning", icon: Truck, label: "Driver" },
            vendor: { variant: "info", icon: Store, label: "Vendor" },
            seller: { variant: "info", icon: Store, label: "Vendor" },
        };

        const roleConfig = config[role] || { variant: "default" as const, icon: UserIcon, label: "Buyer" };
        const Icon = roleConfig.icon;

        return (
            <Badge variant={roleConfig.variant} icon={<Icon className="h-3 w-3" />}>
                {roleConfig.label}
            </Badge>
        );
    };

    const getUserDisplayName = (user: UserDetail) => {
        return user.owner_name || user.business_name || user.email?.split("@")[0] || "Unknown User";
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            </div>
        );
    }

    if (!user) {
        return (
            <div className="text-center py-12">
                <p className="text-slate-500">User not found</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <Link
                        href="/admin/customers"
                        className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span className="text-sm font-medium">Back to Users</span>
                    </Link>
                </div>
                {!editing ? (
                    <Button onClick={() => setEditing(true)} className="flex items-center gap-2">
                        <Edit2 className="h-4 w-4" />
                        Edit User
                    </Button>
                ) : (
                    <div className="flex gap-2">
                        <Button onClick={handleSave} disabled={saving}>
                            <Save className="h-4 w-4 mr-2" />
                            {saving ? "Saving..." : "Save"}
                        </Button>
                        <Button onClick={() => setEditing(false)} variant="outline">
                            <X className="h-4 w-4 mr-2" />
                            Cancel
                        </Button>
                    </div>
                )}
            </div>

            <div>
                <h1 className="text-2xl font-bold font-display text-slate-900">{getUserDisplayName(user)}</h1>
                <p className="text-slate-500 mt-1">User ID: {user.id}</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - User Info & Orders */}
                <div className="lg:col-span-2 space-y-6">
                    {/* User Info Card */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-start gap-6 mb-6">
                            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-2xl font-bold text-emerald-700">
                                {getUserDisplayName(user).substring(0, 2).toUpperCase()}
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                    <h2 className="text-xl font-bold text-slate-900">{getUserDisplayName(user)}</h2>
                                    {getRoleBadge(user.role)}
                                    <UserStatusBadge status={(user.verification_status as any) || "pending"} />
                                </div>
                                <p className="text-slate-600">{user.email}</p>
                            </div>
                        </div>

                        {editing ? (
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Business Name</label>
                                    <input
                                        type="text"
                                        value={editForm.business_name}
                                        onChange={(e) => setEditForm({ ...editForm, business_name: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Owner Name</label>
                                    <input
                                        type="text"
                                        value={editForm.owner_name}
                                        onChange={(e) => setEditForm({ ...editForm, owner_name: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                                    <input
                                        type="text"
                                        value={editForm.phone}
                                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Verification Status</label>
                                    <select
                                        value={editForm.verification_status}
                                        onChange={(e) => {
                                            setEditForm({ ...editForm, verification_status: e.target.value });
                                            handleUpdateStatus(e.target.value);
                                        }}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="verified">Verified</option>
                                        <option value="rejected">Rejected</option>
                                        <option value="suspended">Suspended</option>
                                    </select>
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Delivery Address</label>
                                    <textarea
                                        value={editForm.delivery_address}
                                        onChange={(e) => setEditForm({ ...editForm, delivery_address: e.target.value })}
                                        rows={2}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-slate-500">Business Name</p>
                                    <p className="font-medium text-slate-900">{user.business_name || "N/A"}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500">Owner Name</p>
                                    <p className="font-medium text-slate-900">{user.owner_name || "N/A"}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500">Phone</p>
                                    <p className="font-medium text-slate-900">{user.phone || "N/A"}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500">Role</p>
                                    <p className="font-medium text-slate-900 capitalize">{user.role}</p>
                                </div>
                                <div className="col-span-2">
                                    <p className="text-slate-500">Delivery Address</p>
                                    <p className="font-medium text-slate-900">{user.delivery_address || "N/A"}</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Order History */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center gap-3 mb-6">
                            <ShoppingBag className="h-5 w-5 text-emerald-600" />
                            <h3 className="font-semibold text-slate-900">Recent Orders</h3>
                        </div>

                        {orders.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-slate-200">
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Order #</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Vendor</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Status</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Amount</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {orders.map((order) => (
                                            <tr key={order.id} className="border-b border-slate-100 hover:bg-slate-50">
                                                <td className="py-3 px-4 font-medium">{order.order_number}</td>
                                                <td className="py-3 px-4">{order.vendor_name || "N/A"}</td>
                                                <td className="py-3 px-4">
                                                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                                                        {order.status}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 font-medium">{formatGBP(order.total_amount)}</td>
                                                <td className="py-3 px-4 text-sm text-slate-600">
                                                    {new Date(order.created_at).toLocaleDateString()}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-slate-500 text-center py-8">No orders yet</p>
                        )}
                    </div>
                </div>

                {/* Right Column - Stats & Credit */}
                <div className="space-y-6">
                    {/* Statistics */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <h3 className="font-semibold text-slate-900 mb-4">Statistics</h3>
                        <div className="space-y-4">
                            <div>
                                <p className="text-sm text-slate-500">Total Orders</p>
                                <p className="text-2xl font-bold text-slate-900">{user.total_orders}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Total Spent</p>
                                <p className="text-2xl font-bold text-slate-900">{formatGBP(user.total_spent)}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Average Order</p>
                                <p className="text-2xl font-bold text-slate-900">{formatGBP(user.average_order_value)}</p>
                            </div>
                        </div>
                    </div>

                    {/* Credit Information */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <CreditCard className="h-5 w-5 text-emerald-600" />
                            <h3 className="font-semibold text-slate-900">Credit Line</h3>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <p className="text-sm text-slate-500">Credit Limit</p>
                                <p className="text-2xl font-bold text-slate-900">{formatGBP(user.credit_limit)}</p>
                                <button
                                    onClick={handleUpdateCreditLimit}
                                    className="text-sm text-emerald-600 hover:text-emerald-700 mt-1"
                                >
                                    Adjust Limit
                                </button>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Credit Used</p>
                                <p className="text-xl font-semibold text-orange-600">{formatGBP(user.credit_used)}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Available Credit</p>
                                <p className="text-xl font-semibold text-green-600">{formatGBP(user.credit_available)}</p>
                            </div>
                            <div className="pt-4 border-t border-slate-200">
                                <div className="w-full bg-slate-200 rounded-full h-2">
                                    <div
                                        className="bg-emerald-600 h-2 rounded-full"
                                        style={{ width: `${Math.min((user.credit_used / user.credit_limit) * 100, 100)}%` }}
                                    ></div>
                                </div>
                                <p className="text-xs text-slate-600 mt-2">
                                    {((user.credit_used / user.credit_limit) * 100).toFixed(1)}% utilized
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Timeline */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <h3 className="font-semibold text-slate-900 mb-4">Timeline</h3>
                        <div className="space-y-3 text-sm">
                            <div>
                                <p className="text-slate-500">Created</p>
                                <p className="font-medium text-slate-900">
                                    {new Date(user.created_at).toLocaleDateString("en-GB", {
                                        day: "numeric",
                                        month: "short",
                                        year: "numeric",
                                    })}
                                </p>
                            </div>
                            <div>
                                <p className="text-slate-500">Updated</p>
                                <p className="font-medium text-slate-900">
                                    {new Date(user.updated_at).toLocaleDateString("en-GB", {
                                        day: "numeric",
                                        month: "short",
                                        year: "numeric",
                                    })}
                                </p>
                            </div>
                            {user.last_login_at && (
                                <div>
                                    <p className="text-slate-500">Last Login</p>
                                    <p className="font-medium text-slate-900">
                                        {new Date(user.last_login_at).toLocaleDateString("en-GB", {
                                            day: "numeric",
                                            month: "short",
                                            year: "numeric",
                                        })}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
