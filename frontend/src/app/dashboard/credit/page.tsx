"use client";

import Link from "next/link";
import { CreditCard, TrendingUp, Clock, ArrowRight, CheckCircle2, Calendar, Loader2 } from "lucide-react";
import { formatGBP } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { api, ShopOrder as Order } from "@/lib/api";
import { useState, useEffect } from "react";

export default function CreditPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Use real user data or fallbacks
  const creditLimit = user?.credit_limit || 2000;
  const creditUsed = user?.credit_used || 0;
  const creditAvailable = creditLimit - creditUsed;
  const utilizationPercent = (creditUsed / creditLimit) * 100;

  useEffect(() => {
    async function fetchHistory() {
      try {
        const response = await api.getCreditTransactions();
        if (response.success && response.data) {
          setTransactions(response.data);
        }
      } catch (error) {
        console.error("Failed to fetch credit history", error);
      } finally {
        setLoading(false);
      }
    }
    fetchHistory();
  }, [user]);

  if (loading && !user) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Credit Line</h1>
        <p className="text-slate-600 mt-1">Manage your buy now, pay later credit using your verified profile</p>
      </div>

      {/* Credit Overview */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {/* Main Credit Card */}
        <div className="md:col-span-2">
          <div className="card p-6 bg-gradient-to-br from-primary-600 to-primary-700 text-white">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <CreditCard className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-primary-200">Available Credit</p>
                  <p className="text-3xl font-bold">{formatGBP(creditAvailable)}</p>
                </div>
              </div>
              <div className="text-right">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-white/20 text-white`}>
                  <CheckCircle2 className="h-4 w-4" />
                  Active Account
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-primary-200">Used: {formatGBP(creditUsed)}</span>
                <span className="text-primary-200">Limit: {formatGBP(creditLimit)}</span>
              </div>
              <div className="h-3 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white dark:bg-slate-900 rounded-full transition-all"
                  style={{ width: `${Math.min(utilizationPercent, 100)}%` }}
                />
              </div>
              <p className="text-xs text-primary-200 mt-2">
                {utilizationPercent.toFixed(0)}% of credit limit used
              </p>
            </div>

            {/* Next Payment - Mocked for now as we don't track due dates yet */}
            <div className="flex items-center justify-between pt-4 border-t border-white/20">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary-200" />
                <span className="text-primary-200">Next statement due</span>
              </div>
              <div className="text-right">
                <p className="font-bold">{formatGBP(creditUsed > 0 ? creditUsed / 3 : 0)}</p>
                <p className="text-sm text-primary-200">
                  End of Month
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="space-y-4">
          <div className="card p-4">
            <h3 className="font-semibold text-slate-900 mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <Link href="/products" className="flex items-center justify-between p-3 rounded-lg bg-primary-50 hover:bg-primary-100 transition-colors group">
                <span className="text-sm font-medium text-slate-900 dark:text-white">Shop Now</span>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-primary-600 group-hover:translate-x-1 transition-all" />
              </Link>
              <button className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 dark:bg-slate-800 transition-colors w-full group">
                <span className="text-sm font-medium text-slate-900 dark:text-white">Make a Payment</span>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 group-hover:translate-x-1 transition-all" />
              </button>
            </div>
          </div>

          {/* Tips */}
          <div className="card p-4 bg-accent-50 border-accent-200">
            <div className="flex gap-3">
              <TrendingUp className="h-5 w-5 text-accent-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-accent-900">Build your credit</p>
                <p className="text-xs text-accent-700 mt-1">
                  Pay on time to increase your credit limit.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Credit Details Grid */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* How it Works - Net-60 Focus */}
        <div className="card p-6">
          <div className="mb-4">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 mb-2">
              Wholedropp Advantage
            </span>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Net-60 Payment Terms</h3>
            <p className="text-sm text-slate-500 mt-1">Unlike Booker & Costco who require immediate payment</p>
          </div>
          <div className="space-y-4">
            {[
              { icon: CreditCard, title: "Order today, pay in 60 days", desc: "Stock your shelves now without impacting cash flow" },
              { icon: Clock, title: "0% interest, no hidden fees", desc: "Simple, transparent terms for UK businesses" },
              { icon: TrendingUp, title: "Build credit, unlock more", desc: "Good payment history increases your limit to £50,000+" },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0">
                  <item.icon className="h-5 w-5 text-primary-600" />
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
          {/* Comparison callout */}
          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <p className="text-sm text-amber-800">
              <strong>Did you know?</strong> Booker charges upfront. With Wholedropp,
              you get 60 days to pay – giving you breathing room to sell before you pay.
            </p>
          </div>
        </div>

        {/* Account Summary */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Account Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Credit Limit</span>
              <span className="font-semibold text-slate-900 dark:text-white">{formatGBP(creditLimit)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Current Balance</span>
              <span className="font-semibold text-warning-600">{formatGBP(creditUsed)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Available</span>
              <span className="font-semibold text-accent-600">{formatGBP(creditAvailable)}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-slate-600 dark:text-slate-400">Account Status</span>
              <span className="badge badge-success">Good Standing</span>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction History (Derived from Orders) */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900 dark:text-white">Recent Transactions</h3>
        </div>

        <div className="divide-y divide-slate-100">
          {transactions.length > 0 ? transactions.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{tx.description || tx.type.toUpperCase()}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {new Date(tx.created_at).toLocaleDateString("en-GB", {
                      day: "numeric", month: "short", year: "numeric"
                    })}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className={`font-semibold ${tx.type === 'payment' ? 'text-green-600' : 'text-slate-900'}`}>
                  {tx.type === 'payment' ? '+' : '-'}{formatGBP(tx.amount)}
                </p>
                <span className="badge badge-secondary">{tx.type}</span>
              </div>
            </div>
          )) : (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400">
              No credit transactions found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
