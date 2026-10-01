"use client";

import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import {
    Bell,
    BellRing,
    TrendingDown,
    Plus,
    Trash2,
    Check,
    X,
    AlertCircle,
    Package
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatGBP } from "@/lib/utils";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

// Types
interface PriceAlert {
    id: string;
    productId: number;
    productName: string;
    productImage?: string;
    currentPrice: number;
    targetPrice: number;
    createdAt: string;
    triggered: boolean;
    triggeredAt?: string;
}

interface PriceAlertContextType {
    alerts: PriceAlert[];
    addAlert: (productId: number, productName: string, currentPrice: number, targetPrice: number, productImage?: string) => void;
    removeAlert: (id: string) => void;
    clearTriggered: () => void;
    hasAlert: (productId: number) => boolean;
    getAlert: (productId: number) => PriceAlert | undefined;
}

// Context
const PriceAlertContext = createContext<PriceAlertContextType | undefined>(undefined);

const STORAGE_KEY = "wholedropp_price_alerts";

export function PriceAlertProvider({ children }: { children: ReactNode }) {
    const [alerts, setAlerts] = useState<PriceAlert[]>([]);
    const { user } = useAuth(); // Assuming useAuth is available globally

    // Load from API on mount and when user changes
    useEffect(() => {
        if (user) {
            loadAlerts();
        } else {
            setAlerts([]);
        }
    }, [user]);

    const loadAlerts = async () => {
        try {
            const response = await api.priceAlerts.list();
            if (response.success && response.data) {
                // Map API response to PriceAlert interface if needed, 
                // assuming backend returns compatible structure
                setAlerts(response.data);
            }
        } catch (error) {
            console.error("Failed to load price alerts", error);
        }
    };

    const addAlert = async (
        productId: number,
        productName: string,
        currentPrice: number,
        targetPrice: number,
        productImage?: string
    ) => {
        try {
            const response = await api.priceAlerts.toggle(productId, targetPrice);
            if (response.success) {
                // Optimistically update or reload
                await loadAlerts();
            } else {
                toast.error(response.error || "Failed to set alert");
            }
        } catch (error) {
            toast.error("Failed to set alert");
        }
    };

    const removeAlert = async (id: string) => {
        try {


            // Find the alert object to get productId
            const alert = alerts.find(a => a.id === id);
            if (!alert) return;

            // Use toggle to remove
            const response = await api.priceAlerts.toggle(alert.productId);

            if (response.success) {
                setAlerts(prev => prev.filter(a => a.id !== id));
            } else {
                toast.error(response.error || "Failed to remove alert");
            }
        } catch (error) {
            toast.error("Failed to remove alert");
        }
    };

    const clearTriggered = async () => {
        // This might need a new API endpoint or loop through alerts
        // For now, client-side only clear from view or individually delete
        setAlerts(prev => prev.filter(a => !a.triggered));
    };

    const hasAlert = (productId: number) => {
        return alerts.some(a => a.productId === productId);
    };

    const getAlert = (productId: number) => {
        return alerts.find(a => a.productId === productId);
    };

    return (
        <PriceAlertContext.Provider value={{
            alerts,
            addAlert,
            removeAlert,
            clearTriggered,
            hasAlert,
            getAlert,
        }}>
            {children}
        </PriceAlertContext.Provider>
    );
}

export function usePriceAlerts() {
    const context = useContext(PriceAlertContext);
    if (!context) {
        throw new Error("usePriceAlerts must be used within PriceAlertProvider");
    }
    return context;
}

// Set Price Alert Button (for product cards/pages)
interface SetPriceAlertButtonProps {
    productId: number;
    productName: string;
    currentPrice: number;
    productImage?: string;
    className?: string;
}

export function SetPriceAlertButton({
    productId,
    productName,
    currentPrice,
    productImage,
    className,
}: SetPriceAlertButtonProps) {
    const { addAlert, removeAlert, hasAlert, getAlert } = usePriceAlerts();
    const [open, setOpen] = useState(false);
    const [targetPrice, setTargetPrice] = useState("");

    const existingAlert = getAlert(productId);
    const isActive = hasAlert(productId);

    const handleSetAlert = () => {
        const target = parseFloat(targetPrice);
        if (isNaN(target) || target <= 0) {
            toast.error("Please enter a valid price");
            return;
        }
        if (target >= currentPrice) {
            toast.error("Target price must be lower than current price");
            return;
        }

        addAlert(productId, productName, currentPrice, target, productImage);
        toast.success(`Price alert set for ${formatGBP(target)}`);
        setOpen(false);
        setTargetPrice("");
    };

    const handleRemoveAlert = () => {
        if (existingAlert) {
            removeAlert(existingAlert.id);
            toast.success("Price alert removed");
        }
    };

    return (
        <div className={cn("relative", className)}>
            <Button
                variant={isActive ? "outline" : "ghost"}
                size="sm"
                onClick={() => isActive ? handleRemoveAlert() : setOpen(!open)}
                className={cn(
                    "h-8 gap-1",
                    isActive && "border-amber-300 text-amber-600 hover:bg-amber-50"
                )}
                title={isActive ? "Remove price alert" : "Set price alert"}
            >
                {isActive ? (
                    <>
                        <BellRing className="h-4 w-4" />
                        <span className="text-xs">{formatGBP(existingAlert?.targetPrice || 0)}</span>
                    </>
                ) : (
                    <>
                        <Bell className="h-4 w-4" />
                        <span className="text-xs hidden sm:inline">Alert</span>
                    </>
                )}
            </Button>

            {open && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                    <div className="absolute right-0 top-full mt-1 w-64 bg-white rounded-lg shadow-xl border border-slate-200 z-50 p-4">
                        <p className="text-sm font-semibold text-slate-900 mb-2">
                            Set Price Alert
                        </p>
                        <p className="text-xs text-slate-500 mb-3">
                            Current: {formatGBP(currentPrice)}
                        </p>

                        <div className="flex gap-2 mb-3">
                            <div className="relative flex-1">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">£</span>
                                <input
                                    type="number"
                                    value={targetPrice}
                                    onChange={(e) => setTargetPrice(e.target.value)}
                                    placeholder="0.00"
                                    step="0.01"
                                    className="w-full pl-7 pr-3 py-2 border rounded-lg text-sm"
                                    autoFocus
                                />
                            </div>
                            <Button size="sm" onClick={handleSetAlert}>
                                <Check className="h-4 w-4" />
                            </Button>
                        </div>

                        {/* Quick suggestions */}
                        <div className="flex gap-2">
                            {[10, 15, 20].map((percent) => {
                                const suggested = currentPrice * (1 - percent / 100);
                                return (
                                    <button
                                        key={percent}
                                        onClick={() => setTargetPrice(suggested.toFixed(2))}
                                        className="flex-1 text-xs py-1.5 px-2 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                                    >
                                        -{percent}%
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

// Price Alerts List Widget (for dashboard)
export function PriceAlertsWidget({ className }: { className?: string }) {
    const { alerts, removeAlert, clearTriggered } = usePriceAlerts();

    const activeAlerts = alerts.filter(a => !a.triggered);
    const triggeredAlerts = alerts.filter(a => a.triggered);

    if (alerts.length === 0) {
        return (
            <Card className={className}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Bell className="h-5 w-5 text-slate-400" />
                        Price Alerts
                    </CardTitle>
                </CardHeader>
                <CardContent className="text-center py-8">
                    <Bell className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-500 mb-2">No price alerts set</p>
                    <p className="text-xs text-slate-400">
                        Set alerts on products to get notified when prices drop
                    </p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className={className}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Bell className="h-5 w-5 text-amber-500" />
                    Price Alerts
                    <Badge className="bg-amber-100 text-amber-700">{alerts.length}</Badge>
                </CardTitle>
                {triggeredAlerts.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={clearTriggered}>
                        Clear triggered
                    </Button>
                )}
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    {/* Triggered alerts first */}
                    {triggeredAlerts.map((alert) => (
                        <AlertItem key={alert.id} alert={alert} onRemove={() => removeAlert(alert.id)} />
                    ))}

                    {/* Active alerts */}
                    {activeAlerts.slice(0, 5).map((alert) => (
                        <AlertItem key={alert.id} alert={alert} onRemove={() => removeAlert(alert.id)} />
                    ))}
                </div>

                {alerts.length > 5 && (
                    <Link href="/dashboard/alerts">
                        <Button variant="ghost" className="w-full mt-4 text-sm">
                            View all {alerts.length} alerts
                        </Button>
                    </Link>
                )}
            </CardContent>
        </Card>
    );
}

function AlertItem({ alert, onRemove }: { alert: PriceAlert; onRemove: () => void }) {
    const savings = alert.currentPrice - alert.targetPrice;
    const percent = ((savings / alert.currentPrice) * 100).toFixed(0);

    return (
        <div className={cn(
            "flex items-center gap-3 p-3 rounded-lg",
            alert.triggered ? "bg-emerald-50 border border-emerald-200" : "bg-slate-50"
        )}>
            <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center border flex-shrink-0">
                {alert.productImage ? (
                    <img src={alert.productImage} alt="" className="w-full h-full object-cover rounded-lg" />
                ) : (
                    <Package className="h-5 w-5 text-slate-400" />
                )}
            </div>

            <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-slate-900 truncate">
                    {alert.productName}
                </p>
                <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500">Alert: {formatGBP(alert.targetPrice)}</span>
                    <Badge className={cn(
                        "text-xs",
                        alert.triggered ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                    )}>
                        {alert.triggered ? "Price dropped!" : `-${percent}%`}
                    </Badge>
                </div>
            </div>

            {alert.triggered && (
                <Link href={`/products/${alert.productId}`}>
                    <Button size="sm" className="h-8">
                        Buy Now
                    </Button>
                </Link>
            )}

            <Button
                variant="ghost"
                size="sm"
                onClick={onRemove}
                className="h-8 w-8 p-0 text-slate-400 hover:text-red-500"
            >
                <Trash2 className="h-4 w-4" />
            </Button>
        </div>
    );
}

// Price Drop Badge (shows on products that match user's alerts)
export function PriceDropBadge({ productId, currentPrice }: { productId: number; currentPrice: number }) {
    const { getAlert } = usePriceAlerts();
    const alert = getAlert(productId);

    if (!alert || currentPrice > alert.targetPrice) return null;

    return (
        <Badge className="bg-emerald-500 text-white animate-pulse">
            <TrendingDown className="h-3 w-3 mr-1" />
            Price Alert!
        </Badge>
    );
}
