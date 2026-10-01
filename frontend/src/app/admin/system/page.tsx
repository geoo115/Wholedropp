/**
 * Admin System Monitoring Page
 * 
 * System health and metrics with:
 * - API response times
 * - Database status
 * - Memory usage
 * - Error rates
 * - Uptime tracking
 */

"use client";

import {
    Server,
    Database,
    Cpu,
    HardDrive,
    Activity,
    AlertTriangle,
    CheckCircle2,
    Clock,
} from "lucide-react";
import {
    PremiumStatCard,
    PremiumDataCard,
    PremiumProgress,
    PremiumMetricGrid,
} from "@/components/dashboard/premium";
import { PremiumAreaChart } from "@/components/dashboard/premium/charts";

export default function AdminSystemPage() {
    // Mock system metrics
    const responseTimeData = Array.from({ length: 24 }, (_, i) => ({
        label: `${i}:00`,
        value: Math.round(50 + Math.random() * 100),
    }));

    const systemMetrics = [
        {
            id: "cpu",
            label: "CPU Usage",
            value: 23,
            icon: Cpu,
            iconColor: "text-blue-600",
            trend: "neutral" as const,
        },
        {
            id: "memory",
            label: "Memory",
            value: 4.2,
            icon: Server,
            iconColor: "text-indigo-600",
            trend: "up" as const,
            trendValue: "GB",
        },
        {
            id: "requests",
            label: "Requests/min",
            value: 1250,
            icon: Activity,
            iconColor: "text-emerald-600",
            trend: "up" as const,
            trendValue: "+125",
        },
    ];

    return (
        <div className="space-y-6 pb-10">
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                    System Monitoring
                </h1>
                <p className="text-slate-500 mt-2 text-lg">
                    Real-time system health and performance metrics
                </p>
            </div>

            {/* Status Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatCard
                    title="System Status"
                    value={99.9}
                    icon={CheckCircle2}
                    iconColor="text-emerald-600"
                    trend="up"
                    trendValue="Operational"
                    trendLabel="99.9% uptime"
                />
                <PremiumStatCard
                    title="API Health"
                    value={100}
                    icon={Activity}
                    iconColor="text-blue-600"
                    trend="up"
                    trendValue="Healthy"
                />
                <PremiumStatCard
                    title="Database"
                    value={42}
                    icon={Database}
                    iconColor="text-indigo-600"
                    trend="neutral"
                    trendLabel="Connected"
                />
                <PremiumStatCard
                    title="Error Rate"
                    value={0.02}
                    icon={AlertTriangle}
                    iconColor="text-emerald-600"
                    trend="down"
                    trendValue="-0.01%"
                    trendLabel="Very low"
                />
            </div>

            {/* Metrics Grid */}
            <PremiumDataCard
                title="System Metrics"
                icon={Activity}
            >
                <PremiumMetricGrid
                    metrics={systemMetrics}
                    columns={3}
                />
            </PremiumDataCard>

            {/* Response Time Chart */}
            <PremiumDataCard
                title="API Response Times"
                subtitle="Last 24 hours (ms)"
                icon={Clock}
            >
                <PremiumAreaChart
                    data={responseTimeData}
                    height={250}
                    color="#6366F1"
                    showGrid
                    showAxes
                    animate
                />
            </PremiumDataCard>

            {/* Resource Usage */}
            <div className="grid lg:grid-cols-2 gap-6">
                <PremiumDataCard
                    title="Resource Usage"
                    icon={Cpu}
                >
                    <div className="space-y-4">
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-semibold text-slate-600">CPU Usage</span>
                                <span className="text-lg font-bold text-slate-900">23%</span>
                            </div>
                            <PremiumProgress value={23} color="primary" size="medium" />
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-semibold text-slate-600">Memory Usage</span>
                                <span className="text-lg font-bold text-slate-900">68%</span>
                            </div>
                            <PremiumProgress value={68} color="warning" size="medium" />
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-semibold text-slate-600">Disk Usage</span>
                                <span className="text-lg font-bold text-slate-900">45%</span>
                            </div>
                            <PremiumProgress value={45} color="success" size="medium" />
                        </div>
                    </div>
                </PremiumDataCard>

                <PremiumDataCard
                    title="Database Metrics"
                    icon={Database}
                >
                    <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                            <span className="text-sm font-semibold text-slate-600">Active Connections</span>
                            <span className="text-lg font-bold text-slate-900">42</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                            <span className="text-sm font-semibold text-slate-600">Queries/sec</span>
                            <span className="text-lg font-bold text-slate-900">125</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                            <span className="text-sm font-semibold text-slate-600">Avg Query Time</span>
                            <span className="text-lg font-bold text-slate-900">12ms</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                            <span className="text-sm font-semibold text-slate-600">Cache Hit Rate</span>
                            <span className="text-lg font-bold text-emerald-600">94.2%</span>
                        </div>
                    </div>
                </PremiumDataCard>
            </div>
        </div>
    );
}
