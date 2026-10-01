"use client";

import { useState, useEffect } from "react";
import {
    Package,
    Truck,
    CheckCircle2,
    Clock,
    MapPin,
    Phone,
    RefreshCw,
    Navigation,
    Box
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface OrderTrackingProps {
    orderId: number;
    status: string;
    createdAt: string;
    confirmedAt?: string | null;
    shippedAt?: string | null;
    deliveredAt?: string | null;
    estimatedDelivery?: string | null;
    driverName?: string | null;
    driverPhone?: string | null;
    driverLocation?: {
        latitude: number;
        longitude: number;
        lastUpdated: string;
    } | null;
    deliveryAddress?: string;
    variant?: "full" | "compact" | "timeline";
    className?: string;
}

interface TrackingStep {
    id: string;
    label: string;
    description: string;
    icon: React.ElementType;
    status: "completed" | "current" | "pending";
    timestamp?: string | null;
}

export function OrderTracking({
    orderId,
    status,
    createdAt,
    confirmedAt,
    shippedAt,
    deliveredAt,
    estimatedDelivery,
    driverName,
    driverPhone,
    driverLocation,
    deliveryAddress,
    variant = "full",
    className,
}: OrderTrackingProps) {
    const [refreshing, setRefreshing] = useState(false);

    // Build tracking steps based on status
    const getStepStatus = (stepOrder: number): "completed" | "current" | "pending" => {
        const statusOrder: Record<string, number> = {
            pending: 0,
            confirmed: 1,
            processing: 1,
            ready: 2,
            out_for_delivery: 3,
            delivered: 4,
        };

        const currentOrder = statusOrder[status] ?? 0;

        if (stepOrder < currentOrder) return "completed";
        if (stepOrder === currentOrder) return "current";
        return "pending";
    };

    const steps: TrackingStep[] = [
        {
            id: "order_placed",
            label: "Order Placed",
            description: "Your order has been received",
            icon: Box,
            status: getStepStatus(0),
            timestamp: createdAt,
        },
        {
            id: "confirmed",
            label: "Confirmed",
            description: "Order confirmed by vendor",
            icon: CheckCircle2,
            status: getStepStatus(1),
            timestamp: confirmedAt,
        },
        {
            id: "ready",
            label: "Ready for Dispatch",
            description: "Order packed and ready",
            icon: Package,
            status: getStepStatus(2),
            timestamp: shippedAt,
        },
        {
            id: "out_for_delivery",
            label: "Out for Delivery",
            description: driverName ? `${driverName} is on the way` : "Driver assigned",
            icon: Truck,
            status: getStepStatus(3),
            timestamp: null,
        },
        {
            id: "delivered",
            label: "Delivered",
            description: "Order delivered successfully",
            icon: CheckCircle2,
            status: getStepStatus(4),
            timestamp: deliveredAt,
        },
    ];

    const currentStep = steps.find(s => s.status === "current");
    const isOutForDelivery = status === "out_for_delivery";

    const formatDate = (dateStr: string | null | undefined) => {
        if (!dateStr) return null;
        return new Date(dateStr).toLocaleString("en-GB", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const handleRefresh = () => {
        setRefreshing(true);
        setTimeout(() => setRefreshing(false), 1000);
        // In real app, this would trigger a refetch
    };

    if (variant === "compact") {
        return (
            <div className={cn("flex items-center gap-4 p-4 bg-white rounded-xl border border-slate-200", className)}>
                <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center",
                    isOutForDelivery ? "bg-blue-100 text-blue-600 animate-pulse" : "bg-slate-100 text-slate-600"
                )}>
                    {currentStep ? <currentStep.icon className="h-6 w-6" /> : <Package className="h-6 w-6" />}
                </div>
                <div className="flex-1">
                    <p className="font-semibold text-slate-900">{currentStep?.label || status}</p>
                    <p className="text-sm text-slate-500">{currentStep?.description}</p>
                </div>
                {isOutForDelivery && driverLocation && (
                    <Badge className="bg-blue-100 text-blue-700">
                        <Navigation className="h-3 w-3 mr-1" />
                        Live
                    </Badge>
                )}
            </div>
        );
    }

    if (variant === "timeline") {
        return (
            <div className={cn("space-y-0", className)}>
                {steps.map((step, index) => (
                    <div key={step.id} className="flex gap-4">
                        {/* Line & Dot */}
                        <div className="flex flex-col items-center">
                            <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center z-10",
                                step.status === "completed" ? "bg-emerald-500 text-white" :
                                    step.status === "current" ? "bg-blue-500 text-white animate-pulse" :
                                        "bg-slate-200 text-slate-400"
                            )}>
                                <step.icon className="h-4 w-4" />
                            </div>
                            {index < steps.length - 1 && (
                                <div className={cn(
                                    "w-0.5 h-12 -mt-1",
                                    step.status === "completed" ? "bg-emerald-500" : "bg-slate-200"
                                )} />
                            )}
                        </div>

                        {/* Content */}
                        <div className="pb-8 flex-1">
                            <div className="flex items-center justify-between">
                                <p className={cn(
                                    "font-semibold",
                                    step.status === "pending" ? "text-slate-400" : "text-slate-900"
                                )}>
                                    {step.label}
                                </p>
                                {step.timestamp && (
                                    <span className="text-xs text-slate-500">{formatDate(step.timestamp)}</span>
                                )}
                            </div>
                            <p className="text-sm text-slate-500">{step.description}</p>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    // Full variant
    return (
        <Card className={className}>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                    <Truck className="h-5 w-5" />
                    Order Tracking #{orderId}
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={handleRefresh} disabled={refreshing}>
                    <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
                </Button>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Status Banner */}
                <div className={cn(
                    "p-4 rounded-xl",
                    isOutForDelivery ? "bg-blue-50 border border-blue-200" :
                        status === "delivered" ? "bg-emerald-50 border border-emerald-200" :
                            "bg-slate-50 border border-slate-200"
                )}>
                    <div className="flex items-center gap-3">
                        <div className={cn(
                            "w-12 h-12 rounded-full flex items-center justify-center",
                            isOutForDelivery ? "bg-blue-500 text-white animate-pulse" :
                                status === "delivered" ? "bg-emerald-500 text-white" :
                                    "bg-slate-200 text-slate-600"
                        )}>
                            {currentStep ? <currentStep.icon className="h-6 w-6" /> : <Package className="h-6 w-6" />}
                        </div>
                        <div className="flex-1">
                            <p className="font-bold text-lg text-slate-900">{currentStep?.label}</p>
                            <p className="text-sm text-slate-600">{currentStep?.description}</p>
                        </div>
                        {estimatedDelivery && status !== "delivered" && (
                            <div className="text-right">
                                <p className="text-xs text-slate-500">Estimated Delivery</p>
                                <p className="font-semibold text-slate-900">{formatDate(estimatedDelivery)}</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Timeline */}
                <div className="flex items-center justify-between relative">
                    {/* Progress Line */}
                    <div className="absolute top-4 left-0 right-0 h-1 bg-slate-200 rounded-full">
                        <div
                            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                            style={{ width: `${(steps.filter(s => s.status === "completed").length / (steps.length - 1)) * 100}%` }}
                        />
                    </div>

                    {steps.map((step) => (
                        <div key={step.id} className="relative flex flex-col items-center z-10">
                            <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center border-2 bg-white",
                                step.status === "completed" ? "border-emerald-500 text-emerald-500" :
                                    step.status === "current" ? "border-blue-500 text-blue-500 ring-4 ring-blue-100" :
                                        "border-slate-200 text-slate-300"
                            )}>
                                <step.icon className="h-4 w-4" />
                            </div>
                            <span className={cn(
                                "text-xs mt-2 font-medium text-center max-w-[80px]",
                                step.status === "pending" ? "text-slate-400" : "text-slate-700"
                            )}>
                                {step.label}
                            </span>
                        </div>
                    ))}
                </div>

                {/* Driver Info (if out for delivery) */}
                {isOutForDelivery && driverName && (
                    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl border border-blue-100">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                                {driverName.charAt(0)}
                            </div>
                            <div>
                                <p className="font-semibold text-slate-900">{driverName}</p>
                                <p className="text-sm text-slate-500">Your delivery driver</p>
                            </div>
                        </div>
                        {driverPhone && (
                            <Button variant="outline" size="sm" className="gap-2">
                                <Phone className="h-4 w-4" />
                                Call
                            </Button>
                        )}
                    </div>
                )}

                {/* Live Location (if available) */}
                {isOutForDelivery && driverLocation && (
                    <div className="p-4 bg-slate-100 rounded-xl">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <Navigation className="h-4 w-4 text-blue-500 animate-pulse" />
                                <span className="text-sm font-medium text-slate-700">Live Location</span>
                            </div>
                            <Badge className="bg-green-100 text-green-700">
                                <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5 animate-pulse" />
                                Active
                            </Badge>
                        </div>

                        {/* Map placeholder - in real app, integrate with Google Maps/Mapbox */}
                        <div className="aspect-video bg-slate-200 rounded-lg flex items-center justify-center relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-br from-blue-100 to-emerald-100 opacity-50" />
                            <div className="text-center z-10">
                                <MapPin className="h-8 w-8 mx-auto text-blue-500 mb-2" />
                                <p className="text-sm font-medium text-slate-700">Driver is nearby</p>
                                <p className="text-xs text-slate-500">
                                    Last updated: {formatDate(driverLocation.lastUpdated)}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Delivery Address */}
                {deliveryAddress && (
                    <div className="flex items-start gap-3 p-4 bg-slate-50 rounded-xl">
                        <MapPin className="h-5 w-5 text-slate-400 mt-0.5" />
                        <div>
                            <p className="text-sm font-medium text-slate-700">Delivery Address</p>
                            <p className="text-sm text-slate-500">{deliveryAddress}</p>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// Simple status badge for order lists
export function DeliveryStatusBadge({ status }: { status: string }) {
    const config: Record<string, { label: string; className: string; icon: React.ElementType }> = {
        pending: { label: "Pending", className: "bg-yellow-100 text-yellow-700", icon: Clock },
        confirmed: { label: "Confirmed", className: "bg-blue-100 text-blue-700", icon: CheckCircle2 },
        processing: { label: "Processing", className: "bg-purple-100 text-purple-700", icon: Package },
        ready: { label: "Ready", className: "bg-indigo-100 text-indigo-700", icon: Package },
        out_for_delivery: { label: "Out for Delivery", className: "bg-cyan-100 text-cyan-700", icon: Truck },
        delivered: { label: "Delivered", className: "bg-emerald-100 text-emerald-700", icon: CheckCircle2 },
        cancelled: { label: "Cancelled", className: "bg-red-100 text-red-700", icon: Clock },
    };

    const { label, className, icon: Icon } = config[status] || config.pending;

    return (
        <Badge className={cn("gap-1", className)}>
            <Icon className="h-3 w-3" />
            {label}
        </Badge>
    );
}
