"use client";

import { Tag, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ComingSoon } from "@/components/ui/empty-state";

export default function BrandsPage() {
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
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Brands Management</h1>
          <p className="text-slate-500 mt-1">Manage product brands and manufacturers.</p>
        </div>
      </div>

      {/* Coming Soon State */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <ComingSoon
          feature="Brands Management"
          className="py-16"
        />
        <div className="border-t border-slate-100 dark:border-slate-800 p-6">
          <div className="flex items-start gap-4 max-w-2xl mx-auto">
            <div className="p-3 bg-emerald-50 rounded-xl">
              <Tag className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">What to expect</h3>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>Create and manage brand profiles</li>
                <li>Associate products with brands</li>
                <li>Brand verification and approval workflow</li>
                <li>Brand performance analytics</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
