"use client";

import { useState, Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Package, AlertCircle, Check, Camera, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, ShopOrder } from "@/lib/api";
import { formatGBP } from "@/lib/utils";

const REFUND_REASONS = [
  { value: "damaged", label: "Items were damaged" },
  { value: "wrong_item", label: "Received wrong items" },
  { value: "missing_item", label: "Some items were missing" },
  { value: "poor_quality", label: "Quality was not as expected" },
  { value: "other", label: "Other issue" }
];

function NewRefundContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedOrderId = searchParams.get("order");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [step, setStep] = useState<"select" | "items" | "details" | "confirm">(preselectedOrderId ? "items" : "select");

  // Form state
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(
    preselectedOrderId ? parseInt(preselectedOrderId) : null
  );
  const [selectedItems, setSelectedItems] = useState<Record<number, { selected: boolean; quantity: number }>>({});
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([]);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const res = await api.getOrders({ status: "delivered" });
      if (res.success && res.data) {
        setOrders(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectedOrder = orders.find(o => o.id === selectedOrderId);
  const eligibleOrders = orders.filter(o => o.status === "delivered");

  const toggleItem = (productId: number, maxQty: number) => {
    setSelectedItems(prev => ({
      ...prev,
      [productId]: prev[productId]?.selected
        ? { ...prev[productId], selected: false }
        : { selected: true, quantity: maxQty }
    }));
  };

  const updateQuantity = (productId: number, qty: number) => {
    setSelectedItems(prev => ({
      ...prev,
      [productId]: { ...prev[productId], quantity: Math.max(1, qty) }
    }));
  };

  const selectedItemsList = selectedOrder?.items?.filter(item => selectedItems[item.product_id]?.selected) || [];
  
  const refundAmount = selectedItemsList.reduce((sum, item) => {
    const qty = selectedItems[item.product_id]?.quantity || item.quantity;
    return sum + (item.unit_price * qty);
  }, 0);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await api.createRefund({
        order_id: selectedOrderId!,
        reason: `${reason}: ${description}`,
        amount: refundAmount
      });
      if (res.success) {
        router.push("/dashboard/refunds?success=true");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="h-10 w-10 animate-spin text-primary-600" /></div>;
  }

  return (
    <div className="max-w-2xl">
      {/* Page Header */}
      <div className="mb-8">
        <Link href="/dashboard/refunds" className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-4">
          <ArrowLeft className="h-4 w-4" />
          Back to refunds
        </Link>
        <h1 className="text-2xl font-bold font-display text-slate-900">Request a Refund</h1>
        <p className="text-slate-600 mt-1">Tell us about the issue and we'll help resolve it</p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-2 mb-8">
        {["select", "items", "details", "confirm"].map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${step === s ? "bg-primary-600 text-white" :
              ["select", "items", "details", "confirm"].indexOf(step) > i
                ? "bg-primary-100 text-primary-600"
                : "bg-slate-100 text-slate-400"
              }`}>
              {["select", "items", "details", "confirm"].indexOf(step) > i ? (
                <Check className="h-4 w-4" />
              ) : (
                i + 1
              )}
            </div>
            {i < 3 && (
              <div className={`w-8 h-0.5 ${["select", "items", "details", "confirm"].indexOf(step) > i
                ? "bg-primary-200"
                : "bg-slate-200"
                }`} />
            )}
          </div>
        ))}
      </div>

      {/* Step 1: Select Order */}
      {step === "select" && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Select Order</h2>
          <p className="text-sm text-slate-600 mb-6">Choose the order you want to request a refund for</p>

          <div className="space-y-3">
            {eligibleOrders.map((order) => (
              <button
                key={order.id}
                onClick={() => { setSelectedOrderId(order.id); setStep("items"); }}
                className={`w-full p-4 rounded-xl border-2 text-left transition-all hover:shadow-md ${selectedOrderId === order.id
                  ? "border-primary-500 bg-primary-50"
                  : "border-slate-200 hover:border-slate-300"
                  }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="font-semibold text-slate-900">{order.order_number}</p>
                  <span className="badge badge-success">Delivered</span>
                </div>
                <p className="text-sm text-slate-600 mb-2">Vendor #{order.vendor_id}</p>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">
                    {new Date(order.created_at).toLocaleDateString("en-GB")}
                  </span>
                  <span className="font-medium text-slate-900">{formatGBP(order.total_amount)}</span>
                </div>
              </button>
            ))}

            {eligibleOrders.length === 0 && (
              <div className="text-center py-8">
                <Package className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No delivered orders eligible for refund</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 2: Select Items */}
      {step === "items" && selectedOrder && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Select Items to Refund</h2>
          <p className="text-sm text-slate-600 mb-6">Choose which items you want to refund</p>

          <div className="space-y-3 mb-6">
            {selectedOrder.items?.map((item, i) => (
              <div
                key={item.id}
                className={`p-4 rounded-xl border-2 transition-all ${selectedItems[item.product_id]?.selected
                  ? "border-primary-500 bg-primary-50"
                  : "border-slate-200"
                  }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleItem(item.product_id, item.quantity)}
                    className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${selectedItems[item.product_id]?.selected
                      ? "bg-primary-600 border-primary-600 text-white"
                      : "border-slate-300"
                      }`}
                  >
                    {selectedItems[item.product_id]?.selected && <Check className="h-4 w-4" />}
                  </button>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">{item.product?.name || "Product"}</p>
                    <p className="text-sm text-slate-500">
                      {formatGBP(item.unit_price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold text-slate-900">
                    {formatGBP(item.unit_price * item.quantity)}
                  </p>
                </div>

                {selectedItems[item.product_id]?.selected && (
                  <div className="mt-3 pt-3 border-t border-primary-200">
                    <label className="text-sm text-slate-600 mb-2 block">Quantity to refund:</label>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(item.product_id, (selectedItems[item.product_id]?.quantity || 1) - 1)}
                        className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                      >
                        -
                      </button>
                      <span className="w-12 text-center font-medium">
                        {selectedItems[item.product_id]?.quantity || item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.product_id, (selectedItems[item.product_id]?.quantity || item.quantity) + 1)}
                        disabled={(selectedItems[item.product_id]?.quantity || 0) >= item.quantity}
                        className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50 disabled:opacity-50"
                      >
                        +
                      </button>
                      <span className="text-sm text-slate-500">of {item.quantity}</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center">
            <button onClick={() => setStep("select")} className="btn-ghost">
              Back
            </button>
            <Button
              onClick={() => setStep("details")}
              disabled={selectedItemsList.length === 0}
            >
              Continue
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Reason & Details */}
      {step === "details" && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Reason for Refund</h2>
          <p className="text-sm text-slate-600 mb-6">Help us understand what went wrong</p>

          <div className="space-y-4 mb-6">
            <div className="form-group">
              <label className="label">Reason</label>
              <select
                className="select"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              >
                <option value="">Select a reason</option>
                {REFUND_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="label">Description</label>
              <textarea
                className="textarea"
                placeholder="Please describe the issue in detail..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                required
              />
            </div>
          </div>

          <div className="flex justify-between items-center">
            <button onClick={() => setStep("items")} className="btn-ghost">
              Back
            </button>
            <Button
              onClick={() => setStep("confirm")}
              disabled={!reason || !description}
            >
              Review Request
            </Button>
          </div>
        </div>
      )}

      {/* Step 4: Confirm */}
      {step === "confirm" && selectedOrder && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Review Refund Request</h2>
          <p className="text-sm text-slate-600 mb-6">Please confirm the details below</p>

          <div className="space-y-4 mb-6">
            {/* Order Info */}
            <div className="p-4 bg-slate-50 rounded-xl">
              <p className="text-sm text-slate-500 mb-1">Order</p>
              <p className="font-semibold text-slate-900">{selectedOrder.order_number}</p>
              <p className="text-sm text-slate-600">Vendor #{selectedOrder.vendor_id}</p>
            </div>

            {/* Items */}
            <div className="p-4 bg-slate-50 rounded-xl">
              <p className="text-sm text-slate-500 mb-2">Items to refund</p>
              {selectedOrder.items?.filter(item => selectedItems[item.product_id]?.selected).map((item, i) => {
                const qty = selectedItems[item.product_id]?.quantity || item.quantity;
                return (
                  <div key={i} className="flex justify-between text-sm py-1">
                    <span>{qty}x {item.product?.name || "Product"}</span>
                    <span className="font-medium">{formatGBP(item.unit_price * qty)}</span>
                  </div>
                );
              })}
              <div className="border-t border-slate-200 mt-2 pt-2 flex justify-between font-semibold">
                <span>Refund Amount</span>
                <span className="text-primary-600">{formatGBP(refundAmount)}</span>
              </div>
            </div>

            {/* Reason */}
            <div className="p-4 bg-slate-50 rounded-xl">
              <p className="text-sm text-slate-500 mb-1">Reason</p>
              <p className="font-medium text-slate-900">
                {REFUND_REASONS.find(r => r.value === reason)?.label}
              </p>
              <p className="text-sm text-slate-600 mt-2">{description}</p>
            </div>
          </div>

          <div className="flex justify-between items-center">
            <button onClick={() => setStep("details")} className="btn-ghost">
              Back
            </button>
            <Button onClick={handleSubmit} loading={submitting}>
              Submit Refund Request
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function NewRefundPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading Refund Page...</div>}>
      <NewRefundContent />
    </Suspense>
  );
}