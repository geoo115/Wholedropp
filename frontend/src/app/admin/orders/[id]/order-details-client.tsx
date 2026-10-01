"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft, User, Truck } from "lucide-react";
import { api, ShopOrder, User as Driver } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import { toast } from "sonner";
import Link from "next/link";

export default function AdminOrderDetailsClient({ id }: { id: string }) {
    const router = useRouter();
    const orderId = parseInt(id);

    const [order, setOrder] = useState<ShopOrder | null>(null);
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [selectedDriverId, setSelectedDriverId] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [isAssigning, setIsAssigning] = useState(false);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [orderRes, driversRes] = await Promise.all([
                    api.getOrder(orderId),
                    api.admin.getDrivers(),
                ]);

                if (orderRes.success && orderRes.data) {
                    setOrder(orderRes.data);
                } else {
                    toast.error("Failed to load order details.");
                }

                if (driversRes.success && driversRes.data) {
                    setDrivers(driversRes.data);
                } else {
                    toast.error("Failed to load available drivers.");
                }
            } catch (err) {
                console.error("Error loading data:", err);
                toast.error("An error occurred while loading data.");
            } finally {
                setLoading(false);
            }
        };
        if (orderId) {
            loadData();
        }
    }, [orderId]);

    const handleAssignDriver = async () => {
        if (!selectedDriverId) {
            toast.error("Please select a driver.");
            return;
        }
        setIsAssigning(true);
        try {
            const res = await api.admin.assignDriver(orderId, selectedDriverId);
            if (res.success) {
                toast.success("Driver assigned successfully!");
                // Refetch order data to show updated status
                const updatedOrderRes = await api.getOrder(orderId);
                if (updatedOrderRes.success && updatedOrderRes.data) {
                    setOrder(updatedOrderRes.data);
                }
            } else {
                toast.error(`Failed to assign driver: ${res.error}`);
            }
        } catch (err) {
            console.error("Error assigning driver:", err);
            toast.error("An unexpected error occurred.");
        } finally {
            setIsAssigning(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="h-10 w-10 animate-spin text-primary-500" />
            </div>
        );
    }

    if (!order) {
        return (
            <div className="text-center p-8">
                <p>Order not found.</p>
                <Link href="/admin/orders" className="btn btn-primary mt-4">
                    Back to Orders
                </Link>
            </div>
        );
    }

    return (
        <div className="p-6">
            <button onClick={() => router.back()} className="btn btn-ghost mb-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Orders
            </button>

            <h1 className="text-2xl font-bold mb-6">Order #{order.order_number}</h1>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    {/* Order Details */}
                    <div className="card bg-base-100 shadow-xl">
                        <div className="card-body">
                            <h2 className="card-title">Order Details</h2>
                            <p><strong>Status:</strong> {order.status}</p>
                            <p><strong>Total:</strong> {formatGBP(order.total_amount)}</p>
                            <p><strong>Payment Method:</strong> {order.payment_method}</p>
                            <p><strong>Delivery Address:</strong> {order.delivery_address}</p>
                        </div>
                    </div>
                </div>

                {/* Driver Assignment */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body">
                        <h2 className="card-title flex items-center gap-2"><Truck className="h-5 w-5" /> Driver Assignment</h2>

                        {order.assigned_driver_id ? (
                            <div>
                                <p className="font-semibold">Assigned Driver:</p>
                                <div className="flex items-center gap-2 mt-2 p-2 bg-slate-100 rounded">
                                    <User className="h-5 w-5 text-slate-600" />
                                    <span>{drivers.find(d => d.id === order.assigned_driver_id)?.business_name || `Driver ID: ${order.assigned_driver_id}`}</span>
                                </div>
                                <button
                                    className="btn btn-secondary btn-sm mt-4"
                                    onClick={() => setOrder(prev => prev ? { ...prev, assigned_driver_id: undefined } : null)}
                                >
                                    Change Driver
                                </button>
                            </div>
                        ) : (
                            <div className="form-control w-full">
                                <label className="label">
                                    <span className="label-text">Select a Driver</span>
                                </label>
                                <select
                                    className="select select-bordered"
                                    value={selectedDriverId || ""}
                                    onChange={(e) => setSelectedDriverId(Number(e.target.value))}
                                    disabled={isAssigning}
                                >
                                    <option disabled value="">Pick one</option>
                                    {drivers.map(driver => (
                                        <option key={driver.id} value={driver.id}>
                                            {driver.business_name} (ID: {driver.id})
                                        </option>
                                    ))}
                                </select>
                                <button
                                    className="btn btn-primary mt-4"
                                    onClick={handleAssignDriver}
                                    disabled={isAssigning || !selectedDriverId}
                                >
                                    {isAssigning ? <Loader2 className="animate-spin h-5 w-5" /> : "Assign Driver"}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
