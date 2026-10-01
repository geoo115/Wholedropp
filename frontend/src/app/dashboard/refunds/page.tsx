"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RotateCcw, CheckCircle2, Clock, XCircle, AlertCircle, Plus } from "lucide-react";
import { formatGBP } from "@/lib/utils";
import { api, Refund } from "@/lib/api";
import { useAuthReady } from "@/context/auth-context";

const statusConfig: Record<string, { label: string; badge: string; icon: typeof CheckCircle2 }> = {
  pending: { label: "Pending Review", badge: "badge-warning", icon: Clock },
  approved: { label: "Approved", badge: "badge-success", icon: CheckCircle2 },
  rejected: { label: "Rejected", badge: "badge-danger", icon: XCircle },
  processing: { label: "Processing", badge: "badge-primary", icon: AlertCircle },
};

export default function RefundsPage() {
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAuthReady, isAuthenticated } = useAuthReady();

  useEffect(() => {
    if (isAuthReady && isAuthenticated) {
      fetchRefunds();
    } else if (isAuthReady && !isAuthenticated) {
      setLoading(false);
    }
  }, [isAuthReady, isAuthenticated]);

  const fetchRefunds = async () => {
    try {
      const response = await api.getRefunds();
      if (response.success && response.data) {
        setRefunds(response.data);
      } else {
        setRefunds([]);
      }
    } catch (error) {
      console.error("Failed to fetch refunds:", error);
    } finally {
      setLoading(false);
    }
  };

  const pendingCount = refunds.filter(r => r.status === "pending").length;
  const approvedCount = refunds.filter(r => r.status === "approved").length;
  const totalRefunded = refunds.filter(r => r.status === "approved").reduce((sum, r) => sum + r.amount, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Refunds</h1>
          <p className="text-slate-600 mt-1">Track your refund requests</p>
        </div>
        <Link href="/dashboard/refunds/new" className="btn-primary">
          <Plus className="h-4 w-4 mr-2" />
          Request Refund
        </Link>
      </div>

      {/* Refund Stats */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-warning-100 flex items-center justify-center">
            <Clock className="h-6 w-6 text-warning-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{pendingCount}</p>
            <p className="text-sm text-slate-600">Pending</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-accent-100 flex items-center justify-center">
            <CheckCircle2 className="h-6 w-6 text-accent-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{approvedCount}</p>
            <p className="text-sm text-slate-600">Approved</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
            <RotateCcw className="h-6 w-6 text-primary-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatGBP(totalRefunded)}</p>
            <p className="text-sm text-slate-600">Total Refunded</p>
          </div>
        </div>
      </div>

      {/* Refunds List */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900 dark:text-white">All Refund Requests</h2>
        </div>

        <div className="divide-y divide-slate-100">
          {refunds.map((refund) => {
            const status = statusConfig[refund.status] || statusConfig.pending;
            const StatusIcon = status.icon;

            return (
              <div key={refund.id} className="p-4 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${refund.status === "approved" ? "bg-accent-100" :
                      refund.status === "pending" ? "bg-warning-100" :
                        refund.status === "rejected" ? "bg-danger-100" :
                          "bg-primary-100"
                      }`}>
                      <StatusIcon className={`h-5 w-5 ${refund.status === "approved" ? "text-accent-600" :
                        refund.status === "pending" ? "text-warning-600" :
                          refund.status === "rejected" ? "text-danger-600" :
                            "text-primary-600"
                        }`} />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{refund.refund_number}</p>
                      <p className="text-sm text-slate-500">Order: {refund.order_number}</p>
                    </div>
                  </div>
                  <span className={`badge ${status.badge}`}>{status.label}</span>
                </div>

                <div className="pl-13">
                  <p className="text-sm text-slate-600 mb-2">{refund.description}</p>

                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <span>Items: {refund.items?.length || 0}</span>
                    <span>Amount: <strong className="text-slate-900 dark:text-white">{formatGBP(refund.amount)}</strong></span>
                    <span>Requested: {new Date(refund.created_at).toLocaleDateString("en-GB")}</span>
                    {refund.resolved_at && (
                      <span>Resolved: {new Date(refund.resolved_at).toLocaleDateString("en-GB")}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {refunds.length === 0 && (
          <div className="p-12 text-center">
            <RotateCcw className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">No refund requests</h3>
            <p className="text-slate-600">You haven't requested any refunds yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
