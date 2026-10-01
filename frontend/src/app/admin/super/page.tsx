"use client";

import { useState } from "react";
import {
    Users,
    Store,
    Truck,
    Settings,
    DollarSign,
    Activity,
    AlertTriangle,
    ShieldAlert,
    Search,
    Filter,
    MoreHorizontal
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatGBP } from "@/lib/utils";
import { cn } from "@/lib/utils";
import Link from "next/link";

// Mock Data for Dashboard
const stats = [
    { label: "Total Revenue", value: 125430, change: "+12%", icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-100" },
    { label: "Active Users", value: 1240, change: "+5%", icon: Users, color: "text-blue-600", bg: "bg-blue-100" },
    { label: "Active Vendors", value: 45, change: "+2", icon: Store, color: "text-purple-600", bg: "bg-purple-100" },
    { label: "Pending Verifications", value: 8, change: "-3", icon: ShieldAlert, color: "text-amber-600", bg: "bg-amber-100" },
];

export default function SuperAdminDashboard() {
    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Super Admin Control Check</h1>
                    <p className="text-slate-500">Platform-wide management and oversight</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline">
                        <Activity className="h-4 w-4 mr-2" />
                        System Logs
                    </Button>
                    <Link href="/admin/settings">
                        <Button variant="primary" className="bg-slate-900 hover:bg-slate-800">
                            <Settings className="h-4 w-4 mr-2" />
                            Platform Settings
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, i) => {
                    const Icon = stat.icon;
                    return (
                        <Card key={i}>
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <div className={cn("p-3 rounded-lg", stat.bg)}>
                                        <Icon className={cn("h-6 w-6", stat.color)} />
                                    </div>
                                    <Badge variant={stat.change.startsWith("+") ? "success" : "secondary"}>
                                        {stat.change}
                                    </Badge>
                                </div>
                                <p className="text-sm text-slate-500 font-medium">{stat.label}</p>
                                <p className="text-2xl font-bold text-slate-900">
                                    {stat.label.includes("Revenue") ? formatGBP(stat.value) : stat.value.toLocaleString()}
                                </p>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            {/* Control Panels Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                {/* User Management */}
                <Card className="col-span-1 md:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-lg font-bold flex items-center gap-2">
                            <Users className="h-5 w-5 text-slate-600" />
                            Recent User Activity
                        </CardTitle>
                        <Link href="/admin/users">
                            <Button variant="ghost" size="sm">View All</Button>
                        </Link>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                                            <span className="font-bold text-slate-600">JD</span>
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-900">John Doe {i}</p>
                                            <p className="text-xs text-slate-500">Retail Buyer · London</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Badge className="bg-emerald-100 text-emerald-700">Active</Badge>
                                        <Button variant="ghost" size="sm">
                                            <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Pending Actions */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg font-bold flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-amber-500" />
                            Action Required
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="p-3 border border-amber-200 bg-amber-50 rounded-lg">
                            <div className="flex justify-between items-start mb-1">
                                <p className="font-semibold text-amber-900">New Vendor Application</p>
                                <span className="text-xs text-amber-700">2h ago</span>
                            </div>
                            <p className="text-sm text-amber-800 mb-2">"Best Drinks Ltd" requested to join.</p>
                            <div className="flex gap-2">
                                <Button size="sm" variant="primary" className="bg-amber-600 hover:bg-amber-700 h-7 text-xs">Review</Button>
                            </div>
                        </div>

                        <div className="p-3 border border-blue-200 bg-blue-50 rounded-lg">
                            <div className="flex justify-between items-start mb-1">
                                <p className="font-semibold text-blue-900">High Value Order</p>
                                <span className="text-xs text-blue-700">15m ago</span>
                            </div>
                            <p className="text-sm text-blue-800 mb-2">Order #10234 above £5,000 threshold.</p>
                            <div className="flex gap-2">
                                <Button size="sm" variant="primary" className="bg-blue-600 hover:bg-blue-700 h-7 text-xs">Verify</Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Global Controls */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg font-bold flex items-center gap-2">
                            <Settings className="h-5 w-5 text-slate-600" />
                            Quick Controls
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-medium text-slate-900">Platform Status</p>
                                <p className="text-xs text-slate-500">Global availability</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-sm font-medium text-emerald-600">Online</span>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100">
                            <p className="font-medium text-slate-900 mb-2">Commission Override</p>
                            <div className="flex gap-2">
                                <Input type="number" placeholder="10.0" className="h-8 w-20" />
                                <Button size="sm" variant="outline" className="h-8">% Update Global</Button>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100">
                            <Button variant="destructive" size="sm" className="w-full">
                                Maintenance Mode
                            </Button>
                        </div>
                    </CardContent>
                </Card>

            </div>
        </div>
    );
}
