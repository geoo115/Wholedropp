"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
    Search,
    Filter,
    Download,
    RefreshCcw,
    ChevronRight,
    Package,
    ShoppingBag
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatGBP } from "@/lib/utils";
import { DeliveryStatusBadge } from "@/components/orders/order-tracking";
import { api, ShopOrder } from "@/lib/api";
import { toast } from "sonner";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";

export default function OrdersPage() {
    const [searchQuery, setSearchQuery] = useState("");
    const [activeTab, setActiveTab] = useState("all");
    const [isLoading, setIsLoading] = useState(true);
    const [orders, setOrders] = useState<ShopOrder[]>([]);

    useEffect(() => {
        const fetchOrders = async () => {
            setIsLoading(true);
            try {
                // Determine status filter based on activeTab
                // Note: API might support specific status filtering
                const res = await api.getOrders({ page_size: 50 }); // Fetch recent 50 orders
                if (res.success && res.data) {
                    setOrders(res.data as ShopOrder[]); // Type assertion if needed based on API return
                } else {
                    toast.error("Failed to load orders");
                }
            } catch (error) {
                console.error("Error fetching orders:", error);
                toast.error("An error occurred while loading orders");
            } finally {
                setIsLoading(false);
            }
        };

        fetchOrders();
    }, []);

    const filteredOrders = orders.filter(order => {
        const vendorName = order.vendor_name || "Unknown Vendor";
        const orderNum = order.order_number || String(order.id);

        const matchesSearch = orderNum.toLowerCase().includes(searchQuery.toLowerCase()) ||
            vendorName.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesTab = activeTab === "all" ? true :
            activeTab === "active" ? ["pending", "confirmed", "processing", "ready", "out_for_delivery"].includes(order.status) :
                activeTab === order.status;

        return matchesSearch && matchesTab;
    });

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
            <Navbar />

            <main className="flex-1">
                {/* Premium Hero Section */}
                <section className="bg-slate-900 text-white py-12 relative overflow-hidden">
                    <div className="absolute inset-0 opacity-10 bg-[url('/grid.svg')]"></div>
                    <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-primary-500/20 rounded-full blur-[100px] pointer-events-none" />

                    <div className="container-width relative z-10">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                            <div>
                                <h1 className="text-3xl md:text-4xl font-bold font-display mb-2">My Orders</h1>
                                <p className="text-slate-400 max-w-xl">
                                    Track, manage, and reorder from your recent purchases.
                                    Download invoices for your accounting in one click.
                                </p>
                            </div>
                            <div className="flex gap-4">
                                <div className="text-right hidden sm:block">
                                    {/* Calculated client-side for now, ideally verified by backend stats */}
                                    <div className="text-2xl font-bold text-emerald-400">
                                        {formatGBP(orders.reduce((sum, o) => sum + (o.total_amount || 0), 0))}
                                    </div>
                                    <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Total Spend</div>
                                </div>
                                <div className="h-10 w-px bg-slate-700 hidden sm:block"></div>
                                <div className="text-right hidden sm:block">
                                    <div className="text-2xl font-bold text-blue-400">{orders.filter(o => ['pending', 'confirmed', 'processing', 'out_for_delivery'].includes(o.status)).length}</div>
                                    <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Active Orders</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="container-width -mt-6 relative z-20 pb-20">
                    {/* Controls & Filters */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
                        <Tabs defaultValue="all" className="w-full md:w-auto" onValueChange={setActiveTab}>
                            <TabsList className="grid w-full grid-cols-4 md:w-auto bg-slate-100 p-1">
                                <TabsTrigger value="all">All</TabsTrigger>
                                <TabsTrigger value="active">Active</TabsTrigger>
                                <TabsTrigger value="delivered">Delivered</TabsTrigger>
                                <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
                            </TabsList>
                        </Tabs>

                        <div className="flex items-center gap-3 w-full md:w-auto">
                            <div className="relative flex-1 md:w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search order # or vendor..."
                                    className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <Button variant="outline" size="sm" className="hidden sm:flex gap-2">
                                <Filter className="h-4 w-4" /> Filter
                            </Button>
                        </div>
                    </div>

                    {/* Orders List */}
                    {isLoading ? (
                        <div className="space-y-4">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="h-48 bg-white rounded-xl border border-slate-200 animate-pulse" />
                            ))}
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {filteredOrders.length > 0 ? (
                                filteredOrders.map((order) => {
                                    // Derive images and count from items
                                    const images = order.items?.slice(0, 4).map(i => i.product?.image_url).filter(Boolean) as string[] || [];
                                    const itemsCount = order.items?.reduce((sum, i) => sum + i.quantity, 0) || 0;

                                    return (
                                        <div key={order.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow group">
                                            {/* Order Header */}
                                            <div className="bg-slate-50/50 p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 bg-white rounded-lg border border-slate-200 flex items-center justify-center p-1 overflow-hidden">
                                                        <ShoppingBag className="h-5 w-5 text-slate-400" />
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-bold text-slate-900">{order.vendor_name || 'Unknown Vendor'}</span>
                                                            <ChevronRight className="h-4 w-4 text-slate-400" />
                                                            <Link href={`/orders/${order.id}`} className="text-sm text-primary-600 hover:underline font-medium">
                                                                {order.order_number || `#${order.id}`}
                                                            </Link>
                                                        </div>
                                                        <div className="text-xs text-slate-500 mt-0.5">
                                                            Placed on {new Date(order.created_at).toLocaleDateString()} at {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <div className="text-right">
                                                        <div className="text-xs text-slate-500">Total Amount</div>
                                                        <div className="font-bold text-slate-900">{formatGBP(order.total_amount)}</div>
                                                    </div>
                                                    <div className="h-8 w-px bg-slate-200 hidden sm:block"></div>
                                                    <DeliveryStatusBadge status={order.status} />
                                                </div>
                                            </div>

                                            {/* Order Body */}
                                            <div className="p-6">
                                                <div className="flex flex-col md:flex-row gap-6">
                                                    {/* Left: Product Preview */}
                                                    <div className="flex-1">
                                                        {order.status === 'out_for_delivery' && (
                                                            <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-4">
                                                                <div className="flex items-center gap-3 mb-2">
                                                                    <div className="relative">
                                                                        <div className="w-3 h-3 bg-blue-500 rounded-full animate-ping absolute inset-0 opacity-75"></div>
                                                                        <div className="w-3 h-3 bg-blue-500 rounded-full relative"></div>
                                                                    </div>
                                                                    <span className="font-semibold text-blue-800">Order Out for Delivery</span>
                                                                </div>
                                                                <p className="text-sm text-blue-600 pl-6">
                                                                    Your order is on its way!
                                                                </p>
                                                            </div>
                                                        )}

                                                        <div className="flex items-center gap-2 mb-3">
                                                            <Package className="h-4 w-4 text-slate-400" />
                                                            <span className="text-sm font-medium text-slate-700">{itemsCount} Items</span>
                                                        </div>

                                                        {/* Product Thumbnails */}
                                                        <div className="flex -space-x-2 overflow-hidden mb-4 min-h-[48px]">
                                                            {images.length > 0 ? (
                                                                images.map((img, idx) => (
                                                                    <div key={idx} className="relative w-12 h-12 rounded-lg border-2 border-white shadow-sm bg-slate-100 overflow-hidden hover:scale-110 transition-transform z-0 hover:z-10">
                                                                        <ImageWithFallback
                                                                            src={img}
                                                                            alt="Product"
                                                                            fill
                                                                            className="object-cover"
                                                                            fallbackType="product"
                                                                        />
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <div className="w-12 h-12 rounded-lg bg-slate-100 border-2 border-white flex items-center justify-center">
                                                                    <Package className="h-6 w-6 text-slate-300" />
                                                                </div>
                                                            )}

                                                            {(itemsCount > images.length) && (
                                                                <div className="relative w-12 h-12 rounded-lg border-2 border-white shadow-sm bg-slate-50 flex items-center justify-center text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors z-0">
                                                                    +{itemsCount - images.length}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Right: Actions */}
                                                    <div className="flex flex-col sm:flex-row md:flex-col gap-3 justify-center min-w-[180px]">
                                                        <Link href={`/orders/${order.id}`}>
                                                            <Button className="w-full" variant={order.status === 'delivered' ? "secondary" : "primary"}>
                                                                {order.status === 'delivered' ? 'View Details' : 'Track Order'}
                                                            </Button>
                                                        </Link>

                                                        {order.status === 'delivered' && (
                                                            <Button variant="outline" className="w-full gap-2">
                                                                <RefreshCcw className="h-3.5 w-3.5" /> Buy Again
                                                            </Button>
                                                        )}

                                                        <Button variant="ghost" className="w-full gap-2 text-slate-500">
                                                            <Download className="h-3.5 w-3.5" /> Invoice
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="bg-white rounded-xl border border-slate-200 border-dashed p-12 text-center">
                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Search className="h-8 w-8 text-slate-300" />
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-900 mb-2">No orders found</h3>
                                    <p className="text-slate-500 mb-6">We couldn't find any orders matching your criteria.</p>
                                    <Button variant="outline" onClick={() => { setSearchQuery(""); setActiveTab("all"); }}>
                                        Clear Filters
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Pagination - To be implemented with API */}
                    {!isLoading && filteredOrders.length >= 50 && (
                        <div className="mt-8 flex justify-center">
                            <p className="text-sm text-slate-500">Showing recent orders. Pagination coming soon.</p>
                        </div>
                    )}
                </div>
            </main>

            <Footer />
        </div>
    );
}
