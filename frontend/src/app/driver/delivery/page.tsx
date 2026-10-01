"use client";

import { useAuth } from "@/context/auth-context";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Calendar, CheckCircle, Clock } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import ProofOfDelivery from "@/components/driver/proof-of-delivery";
import { api } from "@/lib/api";

import dynamic from 'next/dynamic';

const RouteMap = dynamic(() => import('@/components/driver/route-map'), {
    ssr: false,
    loading: () => <div className="h-[300px] w-full bg-slate-100 animate-pulse rounded-lg" />
});

export default function DriverDeliveriesPage() {
    const { user } = useAuth();
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    // Simulating driver location (London)
    const [driverLocation, setDriverLocation] = useState({ lat: 51.505, lng: -0.09 });
    const { toast } = useToast();

    const fetchDeliveries = async () => {
        const result = await api.driver.getDeliveries({ limit: 50 });
        if (result.success && result.data) {
            console.log("Deliveries data:", result.data); // Debug log
            setOrders(Array.isArray(result.data) ? result.data : []);
        } else {
            console.error("Failed to fetch deliveries", result.error);
        }
        setLoading(false);
    };

    useEffect(() => {
        if (user) {
            fetchDeliveries();
        }
    }, [user]);

    const handleCompleteDelivery = async (orderId: number, proofUrl: string, otp: string) => {
        try {
            const result = await api.driver.completeDelivery(orderId, {
                otp: otp,
                delivery_proof_url: proofUrl, // Note: Backend correction might be needed if field names mismatch in ApiClient type, but passing raw object works if type is loose or corrected
                // ApiClient.completeDelivery expects { otp?: string; notes?: string }, let's check backend
                // Backend expects: { otp, delivery_proof_url, signature_url }
                // We should update ApiClient type definition later or pass as any to be safe if strict
            } as any);

            if (!result.success) {
                throw new Error(result.error || "Failed to complete delivery");
            }

            toast({
                title: "Success",
                description: "Delivery completed successfully!",
                variant: "default"
            });

            fetchDeliveries();

        } catch (error: any) {
            console.error(error);
            toast({
                title: "Error",
                description: error.message,
                variant: "destructive"
            });
        }
    };

    const activeDeliveries = orders.filter(o => o.status === 'out_for_delivery' || o.status === 'ready' || o.status === 'confirmed');
    const historyDeliveries = orders.filter(o => o.status === 'delivered' || o.status === 'cancelled');

    return (
        <div className="container mx-auto py-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">My Deliveries</h1>
                    <p className="text-slate-500 mt-2">
                        Manage your assigned deliveries and route history.
                    </p>
                </div>
            </div>

            <div className="grid gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Active Deliveries ({activeDeliveries.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <p className="text-slate-500">Loading...</p>
                        ) : activeDeliveries.length > 0 ? (
                            <div className="flex flex-col gap-6">
                                {activeDeliveries.map((order) => (
                                    <div key={order.id} className="border rounded-lg p-4 flex flex-col gap-4 shadow-sm">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-start gap-4">
                                                <div className="bg-blue-100 p-2 rounded-full text-blue-600">
                                                    <MapPin className="h-6 w-6" />
                                                </div>
                                                <div>
                                                    <h3 className="font-semibold">Order #{order.order_number} - {order.user?.business_name || "Customer"}</h3>
                                                    <p className="text-sm text-slate-500">{order.delivery_address}</p>
                                                    <div className="flex gap-2 mt-2">
                                                        <Badge variant={order.status === 'out_for_delivery' ? "secondary" : "outline"}>
                                                            {order.status === 'out_for_delivery' ? 'Out for Delivery' : 'Ready for Pickup'}
                                                        </Badge>
                                                        <Badge variant="outline" className="flex gap-1 items-center">
                                                            <Clock className="w-3 h-3" /> {new Date(order.created_at).toLocaleDateString()}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Proof of Delivery Button */}
                                            {order.status === 'out_for_delivery' && (
                                                <ProofOfDelivery
                                                    orderId={order.id}
                                                    onComplete={(proofUrl, otp) => handleCompleteDelivery(order.id, proofUrl, otp)}
                                                />
                                            )}
                                        </div>

                                        {/* Show map for active deliveries */}
                                        {order.status === 'out_for_delivery' && (
                                            <div className="w-full mt-2">
                                                <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Live Route</p>
                                                <RouteMap
                                                    driverLocation={driverLocation}
                                                    destination={order.delivery_address}
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-slate-500 text-sm">No active deliveries assigned.</div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Recent History</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {historyDeliveries.length > 0 ? (
                            <div className="flex flex-col gap-4">
                                {historyDeliveries.map((order) => (
                                    <div key={order.id} className="flex justify-between items-center border-b last:border-0 pb-4 last:pb-0">
                                        <div>
                                            <p className="font-medium">Order #{order.order_number}</p>
                                            <p className="text-xs text-slate-500">{new Date(order.created_at).toLocaleDateString()}</p>
                                        </div>
                                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Delivered</Badge>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-slate-500 text-sm">No recent deliveries found.</div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
