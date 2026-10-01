"use client";

import { useEffect, useState } from "react";
import { DollarSign, TrendingUp, Clock, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatGBP } from "@/lib/utils";
import { apiUrl } from "@/lib/api-url";

interface VendorBalance {
  total_earnings: number;
  paid_out: number;
  pending_payout: number;
  available_balance: number;
}

interface Payout {
  id: number;
  amount: number;
  status: string;
  created_at: string;
  paid_at?: string;
}

export default function PayoutsPage() {
  const [balance, setBalance] = useState<VendorBalance | null>(null);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestAmount, setRequestAmount] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [balanceRes, payoutsRes] = await Promise.all([
        fetch(apiUrl("/api/v1/seller/payouts/balance"), { credentials: "include" }),
        fetch(apiUrl("/api/v1/seller/payouts/history"), { credentials: "include" })
      ]);

      if (balanceRes.ok) {
        const json = await balanceRes.json();
        setBalance(json.data || json);
      }
      if (payoutsRes.ok) {
        const json = await payoutsRes.json();
        setPayouts(json.data || json);
      }
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestPayout = async () => {
    const amount = parseFloat(requestAmount);
    if (!amount || amount < 10) {
      toast.error("Minimum payout is £10");
      return;
    }

    try {
      const response = await fetch(apiUrl("/api/v1/seller/payouts/request"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ amount }),
      });

      if (response.ok) {
        toast.success("Payout requested successfully");
        setRequestAmount("");
        loadData();
      } else {
        const error = await response.json();
        toast.error(error.error?.message || error.message || "Failed to request payout");
      }
    } catch (error) {
      toast.error("Failed to request payout");
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-[400px]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Payouts</h1>
        <p className="text-slate-500 mt-1">Manage your earnings and payout requests</p>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign className="h-5 w-5 text-emerald-600" />
            <span className="text-sm text-slate-600 dark:text-slate-400">Available Balance</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatGBP(balance?.available_balance || 0)}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            <span className="text-sm text-slate-600 dark:text-slate-400">Total Earnings</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatGBP(balance?.total_earnings || 0)}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-3 mb-2">
            <Download className="h-5 w-5 text-green-600" />
            <span className="text-sm text-slate-600 dark:text-slate-400">Paid Out</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatGBP(balance?.paid_out || 0)}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="h-5 w-5 text-orange-600" />
            <span className="text-sm text-slate-600 dark:text-slate-400">Pending</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatGBP(balance?.pending_payout || 0)}</p>
        </div>
      </div>

      {/* Request Payout */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Request Payout</h2>
        <div className="flex gap-4">
          <input
            type="number"
            value={requestAmount}
            onChange={(e) => setRequestAmount(e.target.value)}
            placeholder="Amount (min £10)"
            className="flex-1 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-slate-800 dark:text-white dark:border-slate-700"
          />
          <Button onClick={handleRequestPayout}>Request Payout</Button>
        </div>
      </div>

      {/* Payout History */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 dark:border-slate-800">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Payout History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800">
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600 dark:text-slate-400">Date</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600 dark:text-slate-400">Amount</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600 dark:text-slate-400">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600 dark:text-slate-400">Paid Date</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((payout) => (
                <tr key={payout.id} className="border-b border-slate-100 dark:border-slate-800 dark:border-slate-800">
                  <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">
                    {new Date(payout.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-sm font-medium text-slate-900 dark:text-white">
                    {formatGBP(payout.amount)}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${payout.status === 'paid' ? 'bg-green-100 text-green-800' :
                      payout.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-slate-100 dark:bg-slate-800 text-slate-800'
                      }`}>
                      {payout.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">
                    {payout.paid_at ? new Date(payout.paid_at).toLocaleDateString() : '-'}
                  </td>
                </tr>
              ))}
              {payouts.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    No payout history yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
