/**
 * Admin Drivers Management Page
 * 
 * Features:
 * - Driver list with status (online/offline)
 * - Live location tracking
 * - Performance ratings
 * - Active delivery info
 * - Quick actions
 */

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
    Users,
    MapPin,
    Star,
    Package,
    Phone,
    Mail,
    TrendingUp,
    Clock,
    CheckCircle2,
    Navigation,
} from "lucide-react";
import { api } from "@/lib/api";
import {
    PremiumDataCard,
    PremiumTable,
    PremiumStatCard,
    PremiumProgress,
    TableColumn,
} from "@/components/dashboard/premium";
import { Button } from "@/components/ui/button";

interface Driver {
    id: number;
    name: string;
    email: string;
    phone: string;
    status: "online" | "offline" | "busy";
    rating: number;
    total_deliveries: number;
    active_delivery?: {
        order_id: number;
        destination: string;
        eta: string;
    };
    location?: {
        lat: number;
        lng: number;
    };
}

export default function AdminDriversPage() {
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDrivers();
    }, []);

    const fetchDrivers = async () => {
        try {
            // TODO: Replace with actual API call
            // const response = await api.admin.getDrivers();

            // Mock data for now
            setDrivers([
                {
                    id: 1,
                    name: "John Smith",
                    email: "john@example.com",
                    phone: "+44 7700 900000",
                    status: "online",
                    rating: 4.8,
                    total_deliveries: 245,
                    active_delivery: {
                        order_id: 12345,
                        destination: "123 High Street, London",
                        eta: "15 min",
                    },
                    location: { lat: 51.5074, lng: -0.1278 },
                },
                {
                    id: 2,
                    name: "Sarah Johnson",
                    email: "sarah@example.com",
                    phone: "+44 7700 900001",
                    status: "busy",
                    rating: 4.9,
                    total_deliveries: 312,
                    active_delivery: {
                        order_id: 12346,
                        destination: "45 Oxford Street, London",
                        eta: "8 min",
                    },
                },
                {
                    id: 3,
                    name: "Mike Williams",
                    email: "mike@example.com",
                    phone: "+44 7700 900002",
                    status: "offline",
                    rating: 4.6,
                    total_deliveries: 189,
                },
            ]);
        } catch (error) {
            console.error("Failed to fetch drivers", error);
        } finally {
            setLoading(false);
        }
    };

    const columns: TableColumn<Driver>[] = [
        {
            key: "name",
            label: "Driver",
            sortable: true,
            render: (val, row) => (
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold">
                        {row.name.charAt(0)}
                    </div>
                    <div>
                        <p className="font-semibold text-slate-900">{val}</p>
                        <p className="text-xs text-slate-500">{row.email}</p>
                    </div>
                </div>
            ),
        },
        {
            key: "status",
            label: "Status",
            render: (val) => {
                const colors = {
                    online: "bg-emerald-100 text-emerald-700 border-emerald-200",
                    busy: "bg-amber-100 text-amber-700 border-amber-200",
                    offline: "bg-slate-100 text-slate-600 border-slate-200",
                };
                return (
                    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${colors[val as keyof typeof colors]}`}>
                        <span className={`w-2 h-2 rounded-full ${val === 'online' ? 'bg-emerald-500' : val === 'busy' ? 'bg-amber-500' : 'bg-slate-400'}`} />
                        {val}
                    </span>
                );
            },
        },
        {
            key: "active_delivery",
            label: "Active Delivery",
            render: (val) => {
                if (!val) return <span className="text-slate-400">—</span>;
                return (
                    <div>
                        <p className="text-sm font-medium text-slate-900">Order #{val.order_id}</p>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                            <Navigation className="h-3 w-3" />
                            ETA: {val.eta}
                        </p>
                    </div>
                );
            },
        },
        {
            key: "rating",
            label: "Rating",
            sortable: true,
            render: (val) => (
                <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                    <span className="font-semibold text-slate-900">{val}</span>
                </div>
            ),
        },
        {
            key: "total_deliveries",
            label: "Deliveries",
            sortable: true,
            align: "right" as const,
            render: (val) => <span className="font-semibold text-slate-900">{val}</span>,
        },
        {
            key: "id",
            label: "Actions",
            align: "center" as const,
            render: (val, row) => (
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => window.open(`tel:${row.phone}`)}>
                        <Phone className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => window.open(`mailto:${row.email}`)}>
                        <Mail className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
    ];

    const onlineDrivers = Array.isArray(drivers) ? drivers.filter(d => d.status === "online").length : 0;
    const busyDrivers = Array.isArray(drivers) ? drivers.filter(d => d.status === "busy").length : 0;
    const avgRating = Array.isArray(drivers) ? drivers.reduce((sum, d) => sum + d.rating, 0) / (drivers.length || 1) : 0;

    return (
        <div className="space-y-6 pb-10">
            {/* Header */}
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                    Driver Management
                </h1>
                <p className="text-slate-500 mt-2 text-lg">
                    Monitor and manage delivery drivers in real-time
                </p>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatCard
                    title="Total Drivers"
                    value={drivers.length}
                    icon={Users}
                    iconColor="text-blue-600"
                    trend="neutral"
                />
                <PremiumStatCard
                    title="Online Now"
                    value={onlineDrivers}
                    icon={CheckCircle2}
                    iconColor="text-emerald-600"
                    trend="up"
                    trendValue={`${onlineDrivers}/${drivers.length}`}
                />
                <PremiumStatCard
                    title="On Delivery"
                    value={busyDrivers}
                    icon={Package}
                    iconColor="text-amber-600"
                    trend="neutral"
                />
                <PremiumStatCard
                    title="Avg Rating"
                    value={avgRating}
                    decimals={1}
                    icon={Star}
                    iconColor="text-amber-600"
                    trend="up"
                    trendValue="+0.2"
                />
            </div>

            {/* Drivers Table */}
            <PremiumDataCard
                title="All Drivers"
                subtitle={`${drivers.length} total drivers`}
                icon={Users}
                padding="none"
            >
                <div className="p-6 pt-0">
                    <PremiumTable
                        columns={columns}
                        data={drivers}
                        rowKey="id"
                        loading={loading}
                    />
                </div>
            </PremiumDataCard>

            {/* Map Placeholder */}
            <PremiumDataCard
                title="Live Locations"
                subtitle="Real-time driver tracking"
                icon={MapPin}
            >
                <div className="aspect-video bg-slate-100 rounded-xl flex items-center justify-center">
                    <div className="text-center">
                        <MapPin className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-500 font-semibold">Interactive Map</p>
                        <p className="text-sm text-slate-400 mt-1">Driver locations would appear here</p>
                    </div>
                </div>
            </PremiumDataCard>
        </div>
    );
}
