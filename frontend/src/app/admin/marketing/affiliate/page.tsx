"use client";

import { Megaphone, ArrowLeft, Users, TrendingUp, DollarSign } from "lucide-react";
import Link from "next/link";
import { ComingSoon } from "@/components/ui/empty-state";

export default function AffiliatePage() {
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
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Affiliate Program</h1>
          <p className="text-slate-500 mt-1">Monitor partner performance and referral payouts.</p>
        </div>
      </div>

      {/* Stats Preview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 flex items-center gap-4 border-l-4 border-l-slate-300">
          <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <Users className="h-6 w-6 text-slate-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Affiliates</p>
            <p className="text-2xl font-bold text-slate-400">-</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 flex items-center gap-4 border-l-4 border-l-slate-300">
          <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <DollarSign className="h-6 w-6 text-slate-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Payouts</p>
            <p className="text-2xl font-bold text-slate-400">-</p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 flex items-center gap-4 border-l-4 border-l-slate-300">
          <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <TrendingUp className="h-6 w-6 text-slate-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Conversion Rate</p>
            <p className="text-2xl font-bold text-slate-400">-</p>
          </div>
        </div>
      </div>

      {/* Coming Soon State */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <ComingSoon
          feature="Affiliate Program"
          className="py-16"
        />
        <div className="border-t border-slate-100 dark:border-slate-800 p-6">
          <div className="flex items-start gap-4 max-w-2xl mx-auto">
            <div className="p-3 bg-emerald-50 rounded-xl">
              <Megaphone className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">What to expect</h3>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>Partner registration and management</li>
                <li>Commission tracking and payouts</li>
                <li>Referral link generation</li>
                <li>Performance analytics dashboard</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
