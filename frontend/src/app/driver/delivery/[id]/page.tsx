"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  MapPin, Package, Clock, Phone, CheckCircle,
  XCircle, Camera, Navigation, ArrowLeft
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { api } from "@/lib/api";

interface DeliveryDetails {
  id: number;
  order_number: string;
  status: string;
  vendor_name: string;
  vendor_phone: string;
  vendor_address: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_latitude: number;
  delivery_longitude: number;
  delivery_notes: string;
  total_amount: number;
  delivery_fee: number;
  created_at: string;
  expected_delivery_date: string;
}

export default function DeliveryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const deliveryId = params.id as string;

  const [delivery, setDelivery] = useState<DeliveryDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [otp, setOtp] = useState("");
  const [proofPhoto, setProofPhoto] = useState<string | null>(null);

  useEffect(() => {
    fetchDeliveryDetails();
  }, [deliveryId]);

  const fetchDeliveryDetails = async () => {
    try {
      const result = await api.driver.getDelivery(parseInt(deliveryId));
      if (result.success && result.data) {
        setDelivery(result.data as any); // Cast because DeliveryDetails interface here has different fields than ShopOrder
      } else {
        console.error("Failed to fetch delivery:", result.error);
      }
    } catch (error) {
      console.error("Failed to fetch delivery:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartDelivery = async () => {
    setActionLoading(true);
    try {
      const result = await api.driver.startDelivery(parseInt(deliveryId));

      if (result.success) {
        alert("Delivery started! Navigate to customer location.");
        fetchDeliveryDetails();
      } else {
        alert("Failed to start delivery: " + result.error);
      }
    } catch (error) {
      alert("Error starting delivery");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteDelivery = async () => {
    if (!otp || otp.length < 4) {
      alert("Please enter the 4-digit OTP from the customer");
      return;
    }

    setActionLoading(true);
    try {
      const result = await api.driver.completeDelivery(parseInt(deliveryId), {
        otp: otp,
        delivery_proof_url: proofPhoto,
      } as any);

      if (result.success) {
        alert("✅ Delivery completed successfully!");
        router.push("/driver/dashboard");
      } else {
        alert(result.message || result.error || "Failed to complete delivery. Please check the OTP.");
      }
    } catch (error) {
      alert("Error completing delivery");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCameraCapture = () => {
    // Trigger camera (simplified - in real app, use a proper camera component)
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.capture = "environment" as any;

    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      if (file) {
        // In real implementation, upload to server
        const reader = new FileReader();
        reader.onloadend = () => {
          setProofPhoto(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    };

    input.click();
  };

  const openDirections = () => {
    if (delivery) {
      // Open in Google Maps / Apple Maps
      const url = `https://www.google.com/maps/dir/?api=1&destination=${delivery.delivery_latitude},${delivery.delivery_longitude}`;
      window.open(url, "_blank");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!delivery) {
    return (
      <div className="text-center py-12">
        <Package className="h-16 w-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-slate-900 mb-2">Delivery not found</h2>
        <Link href="/driver/delivery" className="text-emerald-600 hover:text-emerald-700">
          ← Back to deliveries
        </Link>
      </div>
    );
  }

  const isReady = delivery.status === "ready";
  const isInProgress = delivery.status === "out_for_delivery";
  const isCompleted = delivery.status === "delivered";

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Delivery #{delivery.order_number}</h1>
          <div className="flex items-center gap-2 mt-1">
            <div className={`px-2 py-0.5 rounded text-xs font-semibold ${isCompleted ? "bg-green-100 text-green-700" :
              isInProgress ? "bg-blue-100 text-blue-700" :
                "bg-amber-100 text-amber-700"
              }`}>
              {isCompleted ? "Completed" : isInProgress ? "In Progress" : "Ready for Pickup"}
            </div>
          </div>
        </div>
      </div>

      {/* Pickup Info */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border-2 border-slate-200 dark:border-slate-800 p-6">
        <h2 className="font-semibold text-lg mb-4 flex items-center gap-2">
          <Package className="h-5 w-5 text-blue-600" />
          Pickup Location
        </h2>
        <div className="space-y-3">
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Vendor</div>
            <div className="font-semibold">{delivery.vendor_name}</div>
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Address</div>
            <div>{delivery.vendor_address}</div>
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Contact</div>
            <a href={`tel:${delivery.vendor_phone}`} className="text-emerald-600 hover:underline flex items-center gap-2">
              <Phone className="h-4 w-4" />
              {delivery.vendor_phone}
            </a>
          </div>
        </div>
      </div>

      {/* Delivery Info */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border-2 border-emerald-200 p-6">
        <h2 className="font-semibold text-lg mb-4 flex items-center gap-2">
          <MapPin className="h-5 w-5 text-emerald-600" />
          Delivery Location
        </h2>
        <div className="space-y-3">
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Customer</div>
            <div className="font-semibold">{delivery.customer_name}</div>
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Address</div>
            <div className="font-medium">{delivery.delivery_address}</div>
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Contact</div>
            <a href={`tel:${delivery.customer_phone}`} className="text-emerald-600 hover:underline flex items-center gap-2">
              <Phone className="h-4 w-4" />
              {delivery.customer_phone}
            </a>
          </div>
          {delivery.delivery_notes && (
            <div>
              <div className="text-sm text-slate-500 dark:text-slate-400">Delivery Notes</div>
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg text-sm">
                {delivery.delivery_notes}
              </div>
            </div>
          )}
          <Button onClick={openDirections} variant="outline" className="w-full">
            <Navigation className="h-4 w-4 mr-2" />
            Open in Maps
          </Button>
        </div>
      </div>

      {/* Order Info */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border p-6">
        <h2 className="font-semibold text-lg mb-4">Order Details</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Order Total</div>
            <div className="text-lg font-semibold">£{(delivery.total_amount || 0).toFixed(2)}</div>
          </div>
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Your Earnings</div>
            <div className="text-lg font-semibold text-emerald-600">£{(delivery.delivery_fee || 0).toFixed(2)}</div>
          </div>
        </div>
      </div>

      {/* Actions */}
      {isReady && (
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-xl p-6">
          <h2 className="font-semibold text-lg mb-3">Ready to Start?</h2>
          <p className="text-sm text-slate-600 mb-4">
            Click below to start this delivery and navigate to the customer.
          </p>
          <Button
            onClick={handleStartDelivery}
            className="w-full"
            size="lg"
            loading={actionLoading}
          >
            <CheckCircle className="h-5 w-5 mr-2" />
            Start Delivery
          </Button>
        </div>
      )}

      {isInProgress && (
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-xl p-6">
          <h2 className="font-semibold text-lg mb-4">Complete Delivery</h2>

          {/* OTP Input */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Customer OTP Code
            </label>
            <input
              type="text"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter 4-6 digit code"
              className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg text-center text-2xl font-bold tracking-widest"
            />
            <p className="text-xs text-slate-500 mt-1">Ask the customer for their delivery OTP</p>
          </div>

          {/* Photo Proof */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Delivery Proof (Optional)
            </label>
            {proofPhoto ? (
              <div className="relative">
                <img src={proofPhoto} alt="Delivery proof" className="w-full h-48 object-cover rounded-lg" />
                <button
                  onClick={() => setProofPhoto(null)}
                  className="absolute top-2 right-2 bg-rose-600 text-white p-2 rounded-full"
                >
                  <XCircle className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Button onClick={handleCameraCapture} variant="outline" className="w-full">
                <Camera className="h-5 w-5 mr-2" />
                Take Photo
              </Button>
            )}
          </div>

          <Button
            onClick={handleCompleteDelivery}
            className="w-full"
            size="lg"
            loading={actionLoading}
            disabled={!otp || otp.length < 4}
          >
            <CheckCircle className="h-5 w-5 mr-2" />
            Complete Delivery
          </Button>
        </div>
      )}
    </div>
  );
}
