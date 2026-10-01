"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, Refund } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { RefundStatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ArrowLeft, Filter, CheckCircle, ChevronRight, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { formatGBP } from "@/lib/utils";

export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    loadDisputes();
  }, [filter]);

  const loadDisputes = async () => {
    setLoading(true);
    setError(null);
    try {
      const status = filter === "all" ? undefined : filter;
      const response = await api.admin.getDisputes({ status });
      if (response.success && response.data) {
        setDisputes(response.data);
      } else {
        setDisputes([]);
      }
    } catch (err) {
      console.error("Failed to load disputes", err);
      setError("Failed to load disputes. Please try again.");
      toast.error("Failed to load disputes");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const filterTabs = [
    { key: "all", label: "All Disputes" },
    { key: "pending", label: "Pending Action" },
    { key: "approved", label: "Resolved" },
  ] as const;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 transition-colors"
          aria-label="Back to Dashboard"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm font-medium">Dashboard</span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Dispute Resolution</h1>
          <p className="text-slate-500 mt-1">Manage refunds and vendor disputes.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={loadDisputes}
          leftIcon={<RefreshCw className="h-4 w-4" />}
          aria-label="Refresh disputes"
        >
          Refresh
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white dark:bg-slate-900 p-2 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
        <div className="flex gap-2 items-center">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500 px-2">
            <Filter className="h-4 w-4" />
            <span className="hidden sm:inline">Filter:</span>
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-4 py-2 rounded-lg font-medium text-sm transition-all whitespace-nowrap ${
                  filter === tab.key
                    ? tab.key === "pending"
                      ? "bg-amber-500 text-white shadow-sm"
                      : "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 dark:bg-slate-800"
                }`}
                aria-pressed={filter === tab.key}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      ) : error ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <EmptyState
            type="error"
            title="Failed to Load"
            description={error}
            actionLabel="Try Again"
            onAction={loadDisputes}
          />
        </div>
      ) : disputes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center">
          <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-8 w-8 text-emerald-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-1">All Caught Up!</h3>
          <p className="text-slate-500 dark:text-slate-400">No disputes found matching your filter.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-medium border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4">Ref ID</th>
                  <th className="px-6 py-4">Order</th>
                  <th className="px-6 py-4">Vendor</th>
                  <th className="px-6 py-4">Reason</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {disputes.map((dispute) => (
                  <tr key={dispute.id} className="hover:bg-slate-50 dark:bg-slate-800 transition-colors group">
                    <td className="px-6 py-4 font-mono font-medium text-slate-600 dark:text-slate-400">
                      #{dispute.refund_number?.split("-")[2] || dispute.id}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-medium text-emerald-600">
                        {dispute.order?.order_number || `Order #${dispute.order_id}`}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                      {dispute.vendor_name || `Vendor #${dispute.vendor_id}`}
                    </td>
                    <td className="px-6 py-4">
                      <span className="capitalize px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded text-xs font-medium text-slate-700 dark:text-slate-300">
                        {dispute.reason?.replace(/_/g, " ") || "N/A"}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">{formatGBP(dispute.amount)}</td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{formatDate(dispute.created_at)}</td>
                    <td className="px-6 py-4">
                      <RefundStatusBadge status={dispute.status as any} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link href={`/admin/disputes/${dispute.id}`}>
                        <Button
                          size="sm"
                          variant="outline"
                          rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
                          className="group-hover:border-emerald-200 group-hover:text-emerald-600"
                        >
                          Review
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
