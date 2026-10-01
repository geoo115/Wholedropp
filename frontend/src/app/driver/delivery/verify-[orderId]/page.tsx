"use client";

import { useState } from "react";
import { CheckCircle2, MapPin, Package, AlertCircle, Truck } from "lucide-react";
import { useParams } from "next/navigation";
import { apiUrl } from "@/lib/api-url";

export default function DriverDeliveryPage() {
  const params = useParams();
  const orderId = Number(params.orderId);
  
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError("OTP must be 6 digits");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Session cookie authenticates the driver; the API checks the OTP
      // against the order and that the order is assigned to this driver.
      const res = await fetch(apiUrl(`/api/v1/orders/${orderId}/verify-delivery`), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp })
      });

      if (res.ok) {
        setSuccess(true);
      } else {
        const data = await res.json();
        setError(data.error?.message || "Verification failed. Invalid OTP.");
      }
    } catch (err) {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-emerald-50 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-xl text-center max-w-sm w-full animate-scale-in">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Delivery Verified!</h1>
          <p className="text-slate-600 mb-6">Order #{orderId} has been marked as delivered.</p>
          <button 
            onClick={() => window.location.reload()} 
            className="btn-primary w-full"
          >
            Scan Next Order
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-800 flex flex-col">
      <div className="bg-slate-900 text-white p-6 pb-12">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Truck className="h-6 w-6 text-primary-400" />
          Driver App
        </h1>
        <p className="text-slate-400 text-sm mt-1">Delivery Verification</p>
      </div>

      <div className="flex-1 px-4 -mt-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg p-6 max-w-md mx-auto">
          <div className="flex items-center justify-between mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Order</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">#{orderId}</p>
            </div>
            <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center text-primary-600">
              <Package className="h-6 w-6" />
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Enter Customer OTP
              </label>
              <input
                type="tel"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000 000"
                className="w-full text-center text-3xl tracking-[0.5em] font-mono py-4 border-2 border-slate-200 dark:border-slate-800 rounded-xl focus:border-primary-500 focus:ring-0 outline-none transition-colors"
                autoFocus
              />
              <p className="text-xs text-slate-500 mt-2 text-center">
                Ask customer for the 6-digit code in their order details
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2 animate-shake">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}

            <button
              onClick={handleVerify}
              disabled={loading || otp.length !== 6}
              className="w-full btn-primary h-14 text-lg font-bold shadow-lg shadow-primary-500/20 disabled:opacity-50 disabled:shadow-none"
            >
              {loading ? "Verifying..." : "Verify Delivery"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
