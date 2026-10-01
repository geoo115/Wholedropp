"use client";

import { useEffect, useState } from "react";
import { Filter, Search, Calendar, User, FileText } from "lucide-react";
import { PremiumDataCard, PremiumTable, TableColumn } from "@/components/dashboard/premium";
import { apiUrl } from "@/lib/api-url";

interface AuditLog {
    id: number;
    user_id: number;
    user_name: string;
    action: string;
    resource: string;
    resource_id: number;
    details: string;
    ip_address: string;
    created_at: string;
}

export default function AuditLogsPage() {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionFilter, setActionFilter] = useState("");
    const [resourceFilter, setResourceFilter] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        loadLogs();
    }, [actionFilter, resourceFilter, searchQuery]);

    const loadLogs = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (actionFilter) params.append("action", actionFilter);
            if (resourceFilter) params.append("resource", resourceFilter);
            if (searchQuery) params.append("search", searchQuery);

            const response = await fetch(apiUrl(`/api/v1/admin/audit-logs?${params}`), {
                credentials: "include",
            });
            if (response.ok) {
                const data = await response.json();
                // Handle wrapped response (e.g. {success: true, data: [...]}) or direct array
                let logsData = [];
                if (Array.isArray(data)) {
                    logsData = data;
                } else if (data && typeof data === 'object' && Array.isArray((data as any).data)) {
                    logsData = (data as any).data;
                } else {
                    console.warn("Audit logs API returned unexpected format:", data);
                    logsData = [];
                }
                setLogs(logsData);
            } else {
                setLogs([]);
            }
        } catch (error) {
            console.error("Failed to load audit logs:", error);
        } finally {
            setLoading(false);
        }
    };

    const getActionBadge = (action: string) => {
        const styles: Record<string, string> = {
            create: "bg-green-100 text-green-800",
            update: "bg-blue-100 text-blue-800",
            delete: "bg-red-100 text-red-800",
            view: "bg-slate-100 text-slate-800",
        };
        return styles[action.toLowerCase()] || "bg-slate-100 text-slate-800";
    };

    // Filter logs based on search
    const filteredLogs = Array.isArray(logs) ? logs.filter(log => {
        if (!searchQuery) return true;
        const search = searchQuery.toLowerCase();
        return (
            log.user_name?.toLowerCase().includes(search) ||
            log.action?.toLowerCase().includes(search) ||
            log.resource?.toLowerCase().includes(search) ||
            log.details?.toLowerCase().includes(search) ||
            log.ip_address?.toLowerCase().includes(search)
        );
    }) : [];

    // Table columns
    const columns: TableColumn<AuditLog>[] = [
        {
            key: "created_at",
            label: "Timestamp",
            sortable: true,
            render: (val) => new Date(val).toLocaleString("en-GB", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            }),
        },
        {
            key: "user_name",
            label: "User",
            sortable: true,
            render: (val) => <span className="font-semibold text-slate-900">{val || "System"}</span>,
        },
        {
            key: "action",
            label: "Action",
            sortable: true,
            render: (val) => (
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getActionBadge(val)}`}>
                    {val}
                </span>
            ),
        },
        {
            key: "resource",
            label: "Resource",
            sortable: true,
            render: (val, row) => `${val} #${row.resource_id}`,
        },
        {
            key: "details",
            label: "Details",
            render: (val) => <span className="text-sm text-slate-600 max-w-md truncate block">{val}</span>,
        },
        {
            key: "ip_address",
            label: "IP Address",
            render: (val) => <span className="text-sm text-slate-500 font-mono">{val}</span>,
        },
    ];

    return (
        <div className="space-y-6 pb-10">
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">Audit Logs</h1>
                <p className="text-slate-500 mt-2 text-lg">
                    Track all administrative actions and changes
                </p>
            </div>

            {/* Advanced Filters */}
            <PremiumDataCard
                title="Filters"
                icon={Filter}
            >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Search */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Search
                        </label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search logs..."
                                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                            />
                        </div>
                    </div>

                    {/* Action Filter */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Action
                        </label>
                        <select
                            value={actionFilter}
                            onChange={(e) => setActionFilter(e.target.value)}
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                        >
                            <option value="">All Actions</option>
                            <option value="create">Create</option>
                            <option value="update">Update</option>
                            <option value="delete">Delete</option>
                            <option value="view">View</option>
                            <option value="login">Login</option>
                            <option value="logout">Logout</option>
                        </select>
                    </div>

                    {/* Resource Filter */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Resource
                        </label>
                        <select
                            value={resourceFilter}
                            onChange={(e) => setResourceFilter(e.target.value)}
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                        >
                            <option value="">All Resources</option>
                            <option value="user">Users</option>
                            <option value="vendor">Vendors</option>
                            <option value="product">Products</option>
                            <option value="order">Orders</option>
                            <option value="category">Categories</option>
                            <option value="settings">Settings</option>
                        </select>
                    </div>
                </div>

                {/* Active Filters Summary */}
                {(actionFilter || resourceFilter || searchQuery) && (
                    <div className="mt-4 pt-4 border-t border-slate-200">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-slate-600">Active Filters:</span>
                            {actionFilter && (
                                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                                    Action: {actionFilter}
                                </span>
                            )}
                            {resourceFilter && (
                                <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                                    Resource: {resourceFilter}
                                </span>
                            )}
                            {searchQuery && (
                                <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
                                    Search: "{searchQuery}"
                                </span>
                            )}
                            <button
                                onClick={() => {
                                    setActionFilter("");
                                    setResourceFilter("");
                                    setSearchQuery("");
                                }}
                                className="ml-2 text-xs text-slate-500 hover:text-slate-700 underline"
                            >
                                Clear all
                            </button>
                        </div>
                    </div>
                )}
            </PremiumDataCard>

            {/* Logs Table */}
            <PremiumDataCard
                title="Activity Log"
                subtitle={`${filteredLogs.length} ${filteredLogs.length === 1 ? 'entry' : 'entries'}`}
                icon={FileText}
                padding="none"
            >
                <div className="p-6 pt-0">
                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
                        </div>
                    ) : filteredLogs.length > 0 ? (
                        <PremiumTable
                            columns={columns}
                            data={filteredLogs}
                            rowKey="id"
                        />
                    ) : (
                        <div className="text-center py-12">
                            <p className="text-slate-500">No audit logs found</p>
                            {(actionFilter || resourceFilter || searchQuery) && (
                                <button
                                    onClick={() => {
                                        setActionFilter("");
                                        setResourceFilter("");
                                        setSearchQuery("");
                                    }}
                                    className="mt-3 text-sm text-emerald-600 hover:text-emerald-700 underline"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </PremiumDataCard>
        </div>
    );
}
