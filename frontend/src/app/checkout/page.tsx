"use client";

import { useState, Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  ShoppingBag, ArrowLeft, CreditCard, Lock, Check,
  Truck, MapPin, Clock, Shield, Store,
  AlertCircle, Plus, Trash2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AddressAutocomplete, Address } from "@/components/ui/address-autocomplete";
import { formatGBP } from "@/lib/utils";
import { useCart } from "@/context/cart-context";
import { useAuth } from "@/context/auth-context";
import { api, UserAddress, UserPreferences } from "@/lib/api";
import { toast } from "sonner";
// Credit service removed - not available in current plan

// --- Zod Schema Definitions ---
const checkoutSchema = z.object({
  deliveryMethod: z.enum(["delivery", "pickup"]),
  paymentMethod: z.enum(["card", "credit_line"]), // Card and credit line payment supported
  address: z.object({
    line1: z.string(),
    line2: z.string().optional(),
    city: z.string(),
    postcode: z.string(),
    instructions: z.string().optional()
  }).optional()
}).refine((data) => {
  if (data.deliveryMethod === "delivery") {
    // strict check for non-empty strings
    const a = data.address;
    return !!a?.line1 && a.line1.length > 0 &&
      !!a?.city && a.city.length > 0 &&
      !!a?.postcode && a.postcode.length > 0;
  }
  return true;
}, {
  message: "Please provide a valid delivery address",
  path: ["address"] // This will flag the error on the address object
});

import { VATBreakdown } from "@/components/checkout/VATBreakdown";

type CheckoutFormValues = z.infer<typeof checkoutSchema>;


function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const vendorIdParam = searchParams.get("vendor");
  const expressMode = searchParams.get("express") === "true"; // Express checkout mode
  const { cart, removeFromCart, vendorCarts } = useCart();
  const items = cart?.items || [];
  const { user } = useAuth();

  // Vendor Logic
  const vendorId = vendorIdParam ? parseInt(vendorIdParam) : null;
  const vendorItems = vendorId
    ? items.filter(item => item.vendor_id === vendorId)
    : items;
  const currentVendorId = vendorId || (vendorItems.length > 0 ? vendorItems[0].vendor_id : null);
  const checkoutItems = currentVendorId ? items.filter(i => i.vendor_id === currentVendorId) : [];

  const currentVendorCart = vendorCarts.find(vc => vc.vendor_id === currentVendorId);
  const vendorName = currentVendorCart?.vendor_name || "Unknown Vendor";

  const [saveAddress, setSaveAddress] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<UserAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | "new">("new");
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [savePreferences, setSavePreferences] = useState(false); // Save checkout preferences
  const [userPreferences, setUserPreferences] = useState<any>(null);

  // Form Setup
  const { register, control, handleSubmit, watch, setValue, reset, formState: { errors, isSubmitting } } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      deliveryMethod: "delivery",
      paymentMethod: "card", // Default to card
      address: {
        line1: "",
        line2: "",
        city: "",
        postcode: "",
        instructions: ""
      }
    }
  });

  // Fetch user preferences for express checkout
  useEffect(() => {
    if (user && expressMode) {
      api.user.getPreferences()
        .then(res => {
          if (res.success && res.data) {
            const data = res.data;
            setUserPreferences(data);
            // Auto-populate preferences
            if (data.delivery_method) {
              setValue('deliveryMethod', data.delivery_method as any);
            }
            if (data.payment_method) {
              setValue('paymentMethod', data.payment_method as any);
            }
            if (data.default_address_id) {
              setSelectedAddressId(data.default_address_id);
            }
          }
        })
        .catch(err => console.error('Failed to load preferences', err));
    }
  }, [user, expressMode, setValue]);

  // Fetch saved addresses
  useEffect(() => {
    if (user) {
      setLoadingAddresses(true);
      api.user.getAddresses().then((res: any) => {
        if (res.success && res.data && res.data.length > 0) {
          setSavedAddresses(res.data);
          // Select default or first
          const defaultAddr = res.data.find((a: UserAddress) => a.is_default) || res.data[0];

          // In express mode, we wait for preferences to dictate selection
          if (!expressMode) {
            setSelectedAddressId(defaultAddr.id);
            // Pre-fill form
            fillAddress(defaultAddr);
          }
        } else {
          // Determine if we should pre-fill from profile (legacy)
          if (user.address || user.delivery_address) {
            const userAddr = user.delivery_address || user.address || "";
            if (userAddr) {
              setValue("address.line1", userAddr, { shouldValidate: true });
            }
            if (user.postcode) {
              setValue("address.postcode", user.postcode, { shouldValidate: true });
            }
          }
        }
      }).catch((err: any) => console.error("Failed to load addresses", err))
        .finally(() => setLoadingAddresses(false));
    }
  }, [user]); // user dependency is enough, adding setValue/fillAddress might cause loops if not careful

  // Reconcile Address Selection for Express Mode
  useEffect(() => {
    if (expressMode && userPreferences?.default_address_id && savedAddresses.length > 0) {
      const prefAddr = savedAddresses.find(a => a.id === userPreferences.default_address_id);
      if (prefAddr) {
        setSelectedAddressId(prefAddr.id);
        fillAddress(prefAddr);
      } else {
        // Fallback if preferred address not found
        const defaultAddr = savedAddresses.find(a => a.is_default) || savedAddresses[0];
        setSelectedAddressId(defaultAddr.id);
        fillAddress(defaultAddr);
      }
    }
  }, [expressMode, userPreferences, savedAddresses, setValue]);

  const fillAddress = (addr: UserAddress) => {
    setValue("address.line1", addr.line1);
    setValue("address.line2", addr.line2 || "");
    setValue("address.city", addr.city);
    setValue("address.postcode", addr.postcode);
  };

  const handleAddressSelection = (id: number | "new") => {
    setSelectedAddressId(id);
    if (id === "new") {
      // Clear form
      setValue("address.line1", "");
      setValue("address.line2", "");
      setValue("address.city", "");
      setValue("address.postcode", "");
    } else {
      const addr = savedAddresses.find(a => a.id === id);
      if (addr) fillAddress(addr);
    }
  };

  // Watch values for fee calculation
  const deliveryMethod = watch("deliveryMethod");
  const deliveryFee = deliveryMethod === "delivery" ? 5.00 : 0;

  // Calculate Subtotal and VAT
  const subtotal = checkoutItems.reduce((sum, item) => sum + ((item.product?.our_price || 0) * item.quantity), 0);

  // Calculate VAT Breakdown
  const vatBreakdown = {
    "20": 0,
    "5": 0,
    "0": 0,
    exempt: 0
  };

  checkoutItems.forEach(item => {
    const price = (item.product?.our_price || 0) * item.quantity;
    // Default to 20% if not specified, or use product's vat_rate
    const rate = item.product?.vat_rate ?? 20;

    // Calculate VAT amount for this item
    const vatAmount = price * (rate / 100);

    if (rate === 20) vatBreakdown["20"] += vatAmount;
    else if (rate === 5) vatBreakdown["5"] += vatAmount;
    else if (rate === 0) vatBreakdown["0"] += vatAmount;
    else vatBreakdown.exempt += vatAmount;
  });

  const totalVAT = Object.values(vatBreakdown).reduce((a, b) => a + b, 0);
  const total = subtotal + totalVAT + deliveryFee;

  // Checkout Handler
  const onSubmit = async (data: CheckoutFormValues) => {
    if (!user) {
      router.push("/auth/login?redirect=/checkout");
      return;
    }

    // Credit line payment removed - not available in current plan

    try {
      let deliveryAddressStr = "";
      if (data.deliveryMethod === "delivery" && data.address) {
        deliveryAddressStr = `${data.address.line1}, ${data.address.line2 ? data.address.line2 + ", " : ""}${data.address.city}, ${data.address.postcode}`;
      } else {
        deliveryAddressStr = "Pickup";
      }

      const payload = {
        items: checkoutItems.map(i => ({
          product_id: i.product_id,
          quantity: i.quantity
        })),
        delivery_address: deliveryAddressStr,
        delivery_notes: data.address?.instructions || "",
        payment_method: data.paymentMethod,
        delivery_method: data.deliveryMethod,
        vendor_id: currentVendorId || 0,
      };

      // api.orders.create returns ApiResponse<Order>, so we need data inside
      const res = await api.createOrder(payload);
      if (!res.success || !res.data) throw new Error(res.message || "Failed to create order");

      const order = res.data;

      // Update user profile or Save Address if requested, before the preferences that refer to it
      let savedAddressId = (typeof selectedAddressId === 'number') ? selectedAddressId : 0;
      if (saveAddress && user && data.deliveryMethod === "delivery" && selectedAddressId === "new") {
        try {
          const newAddress = {
            label: "Home", // Default label, could ask user
            line1: data.address?.line1,
            line2: data.address?.line2,
            city: data.address?.city,
            postcode: data.address?.postcode,
            is_default: savedAddresses.length === 0, // Default if first
            user_id: user.id
          };

          const added = await (api.user as any).addAddress(newAddress);
          savedAddressId = added?.data?.data?.id ?? 0;
          toast.success("Address saved to your profile");
        } catch (err) {
          console.error("Failed to save address", err);
        }
      }

      // Save user preferences if requested
      if (savePreferences && user) {
        try {
          const prefsPayload: UserPreferences = {
            delivery_method: data.deliveryMethod,
            payment_method: data.paymentMethod,
            default_address_id: savedAddressId
          };

          const saved = await api.user.updatePreferences(prefsPayload);
          if (!saved.success) throw new Error(saved.error);
          toast.success("Checkout preferences saved");
        } catch (err) {
          console.error("Failed to save preferences", err);
        }
      }

      // CRITICAL FIX: Create Stripe Checkout session for card payments
      if (data.paymentMethod === 'card') {
        try {
          const checkoutRes = await api.createCheckoutSession(order.id);
          if (checkoutRes.success && checkoutRes.data?.checkout_url) {
            // Redirect to Stripe Checkout
            window.location.href = checkoutRes.data.checkout_url;
            return; // Don't clear cart yet - will be cleared after successful payment
          } else {
            throw new Error(checkoutRes.message || (checkoutRes as any).error || "Failed to create payment session");
          }
        } catch (paymentError: any) {
          console.error("Payment session creation failed", paymentError);
          toast.error(paymentError.message || "Failed to initialize payment. Please try again.");
          // Reset loading state on error
          return;
        }
      }

      // For credit_line or other payment methods, proceed normally
      // Cleanup Cart (use product_id)
      checkoutItems.forEach(item => removeFromCart(item.product_id));

      router.push(`/checkout/success?order_id=${order.order_number || order.id}&payment=${data.paymentMethod}`);

    } catch (error: any) {
      console.error("Checkout failed", error);
      toast.error(error.message || "Checkout failed. Please try again.");
    }
  };

  if (checkoutItems.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No items to checkout</h1>
          <p className="text-slate-600 dark:text-slate-400 mb-4">Please add items to your cart first</p>
          <Link href="/products" className="btn-primary">
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="bg-white dark:bg-slate-900 border-b dark:border-slate-800 sticky top-0 z-10">
        <div className="container-width h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/cart" className="text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-6 w-6 text-primary-600" />
              <span className="text-lg font-bold font-display text-slate-900 dark:text-white">Checkout</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <Lock className="h-4 w-4" />
            Secure checkout
          </div>
        </div>
      </header>

      <main className="container-width py-8">
        <form onSubmit={handleSubmit(onSubmit)} className="grid lg:grid-cols-3 gap-8">
          {/* Main Form Area */}
          <div className="lg:col-span-2 space-y-6">

            {/* Express Mode Indicator */}
            {expressMode && (
              <div className="card p-4 bg-gradient-to-r from-primary-50 to-accent-50 dark:from-primary-900/20 dark:to-accent-900/20 border-2 border-primary-200 dark:border-primary-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center">
                    <Clock className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">Express Checkout</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Using your saved preferences for faster checkout</p>
                  </div>
                </div>
              </div>
            )}

            {/* Vendor Header */}
            <div className="card p-4 flex items-center gap-3 dark:bg-slate-900">
              <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <Store className="h-6 w-6 text-slate-500 dark:text-slate-400" />
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Ordering from</p>
                <h2 className="font-semibold text-slate-900 dark:text-white">{vendorName}</h2>
              </div>
            </div>

            {/* Delivery Method Selector */}
            <div className="card p-6 dark:bg-slate-900">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <Truck className="h-5 w-5 text-primary-600" />
                Delivery Method
              </h3>

              <Controller
                control={control}
                name="deliveryMethod"
                render={({ field }) => (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => field.onChange("delivery")}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${field.value === "delivery" ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                        }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Truck className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                        {field.value === "delivery" && <div className="w-5 h-5 rounded-full bg-primary-600 flex items-center justify-center"><Check className="h-3 w-3 text-white" /></div>}
                      </div>
                      <p className="font-semibold text-slate-900 dark:text-white">Delivery</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">1-3 business days</p>
                      <p className="text-sm font-medium text-primary-600 dark:text-primary-400 mt-1">{formatGBP(5)}</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => field.onChange("pickup")}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${field.value === "pickup" ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                        }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <MapPin className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                        {field.value === "pickup" && <div className="w-5 h-5 rounded-full bg-primary-600 flex items-center justify-center"><Check className="h-3 w-3 text-white" /></div>}
                      </div>
                      <p className="font-semibold text-slate-900 dark:text-white">Pickup</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Ready in 2 hours</p>
                      <p className="text-sm font-medium text-accent-600 dark:text-accent-400 mt-1">Free</p>
                    </button>
                  </div>
                )}
              />

              {/* Conditional Address Form */}
              {deliveryMethod === "delivery" && (
                <div className="mt-6 space-y-4 animate-fade-in-up">

                  {/* Saved Addresses Selection */}
                  {savedAddresses.length > 0 && (
                    <div className="space-y-3 mb-6">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Select Delivery Address</label>
                      <div className="grid gap-3">
                        {savedAddresses.map(addr => (
                          <div
                            key={addr.id}
                            onClick={() => handleAddressSelection(addr.id)}
                            className={`relative flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${selectedAddressId === addr.id ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                          >
                            <div className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center ${selectedAddressId === addr.id ? 'border-primary-600' : 'border-slate-400'}`}>
                              {selectedAddressId === addr.id && <div className="w-2 h-2 rounded-full bg-primary-600" />}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-slate-900 dark:text-white">{addr.label || "Address"}</span>
                                {addr.is_default && <span className="text-[10px] px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full font-medium">Default</span>}
                              </div>
                              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                                {addr.line1}, {addr.city}, {addr.postcode}
                              </p>
                            </div>
                          </div>
                        ))}

                        <div
                          onClick={() => handleAddressSelection("new")}
                          className={`relative flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${selectedAddressId === "new" ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                        >
                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${selectedAddressId === "new" ? 'border-primary-600' : 'border-slate-400'}`}>
                            {selectedAddressId === "new" && <div className="w-2 h-2 rounded-full bg-primary-600" />}
                          </div>
                          <span className="font-medium text-slate-900 dark:text-white flex items-center gap-2">
                            <Plus className="h-4 w-4" />
                            Add New Address
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Form Fields (always visible but populated if selected, or editable if new) */}
                  {(selectedAddressId === "new" || savedAddresses.length === 0) ? (
                    <div className="space-y-4 animate-fade-in">
                      <AddressAutocomplete
                        label="Address Lookup / Line 1"
                        placeholder="Start typing your address..."
                        {...register("address.line1")}
                        onChange={(val: string) => {
                          setValue("address.line1", val, { shouldValidate: true });
                        }}
                        onSelectAddress={(address: Address) => {
                          setValue("address.line1", address.line1, { shouldValidate: true });
                          setValue("address.city", address.city, { shouldValidate: true });
                          setValue("address.postcode", address.postcode, { shouldValidate: true });
                        }}
                        error={errors.address?.line1?.message}
                      />
                      <Input
                        label="Address line 2 (optional)"
                        placeholder="Suite 100"
                        {...register("address.line2")}
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <Input
                          label="City"
                          placeholder="London"
                          {...register("address.city")}
                          error={errors.address?.city?.message}
                        />
                        <Input
                          label="Postcode"
                          placeholder="SW1A 1AA"
                          {...register("address.postcode")}
                          error={errors.address?.postcode?.message}
                        />
                      </div>

                      <div className="space-y-2 pt-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="save-address"
                            checked={saveAddress}
                            onChange={(e) => setSaveAddress(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 cursor-pointer"
                          />
                          <label htmlFor="save-address" className="text-sm text-slate-600 dark:text-slate-400 select-none cursor-pointer">
                            Save this address for future orders
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="save-preferences"
                            checked={savePreferences}
                            onChange={(e) => setSavePreferences(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 cursor-pointer"
                          />
                          <label htmlFor="save-preferences" className="text-sm text-slate-600 dark:text-slate-400 select-none cursor-pointer">
                            Save checkout preferences for express checkout
                          </label>
                        </div>
                      </div>
                    </div>
                  ) : (
                    // Read only view for selected address
                    <div className="grid grid-cols-2 gap-4 opacity-75 pointer-events-none bg-slate-50 dark:bg-slate-800 p-4 rounded-lg">
                      <div className="col-span-2">
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Selected Address</label>
                        <p className="font-medium text-slate-900 dark:text-white">{watch("address.line1")}</p>
                        <p className="text-sm text-slate-600 dark:text-slate-400">{watch("address.city")}, {watch("address.postcode")}</p>
                      </div>
                      <Input type="hidden" {...register("address.line1")} />
                      <Input type="hidden" {...register("address.city")} />
                      <Input type="hidden" {...register("address.postcode")} />
                      <Input type="hidden" {...register("address.line2")} />
                    </div>
                  )}

                  <Input
                    label="Delivery instructions"
                    placeholder="Ring buzzer..."
                    {...register("address.instructions")}
                  />
                </div>
              )}
            </div>

            {/* Payment Method Selector */}
            <div className="card p-6 dark:bg-slate-900">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary-600" />
                Payment Method
              </h3>

              <Controller
                control={control}
                name="paymentMethod"
                render={({ field }) => (
                  <div className="space-y-3">
                    {/* Credit Line Option */}
                    <button
                      type="button"
                      onClick={() => field.onChange("credit_line")}
                      className={`w-full p-4 rounded-xl border-2 text-left transition-all ${field.value === "credit_line" ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                            <CreditCard className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">Credit Line (BNPL)</p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Buy now, pay later</p>
                          </div>
                        </div>
                        {field.value === "credit_line" && <div className="w-5 h-5 rounded-full bg-primary-600 flex items-center justify-center"><Check className="h-3 w-3 text-white" /></div>}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => field.onChange("card")}
                      className={`w-full p-4 rounded-xl border-2 text-left transition-all ${field.value === "card" ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                            <CreditCard className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">Debit or Credit Card</p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Visa, Mastercard, Amex</p>
                          </div>
                        </div>
                        {field.value === "card" && <div className="w-5 h-5 rounded-full bg-primary-600 flex items-center justify-center"><Check className="h-3 w-3 text-white" /></div>}
                      </div>
                    </button>
                  </div>
                )}
              />
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="card p-6 sticky top-24 dark:bg-slate-900">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Order Summary</h3>
              <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                {checkoutItems.map((item) => (
                  <div key={item.product_id} className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden flex-shrink-0 relative">
                      {item.product?.image_url && <Image src={item.product.image_url} alt={item.product.name} fill className="object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{item.product?.name}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{formatGBP((item.product?.our_price || 0) * item.quantity)}</p>
                  </div>
                ))}
              </div>

              <div className="py-4 space-y-2">
                {/* VAT Breakdown Component replaces standard summary */}
                <VATBreakdown
                  subtotalExVAT={subtotal}
                  vatBreakdown={vatBreakdown}
                  total={total}
                  deliveryFee={deliveryFee}
                />
              </div>

              {/* Error Message */}
              {Object.keys(errors).length > 0 && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  Please fix the errors in the form
                </div>
              )}

              <Button
                type="submit"
                loading={isSubmitting}
                className="w-full"
                size="lg"
              >
                Place Order
              </Button>

              <div className="mt-4 flex items-center justify-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-1"><Lock className="h-3 w-3" /> SSL Encrypted</div>
                <div className="flex items-center gap-1"><Shield className="h-3 w-3" /> Buyer Protection</div>
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading Checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
