"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingCart,
  CreditCard,
  Store,
  AlertCircle,
  Check,
  Trash2,
  ArrowRight,
  Minus,
  Plus,
  Package,
  Truck,
  Shield,
  Gift,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  Zap
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { StepProgress } from "@/components/ui/progress";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { cn } from "@/lib/utils";
import { useCart } from "@/context/cart-context";
import { useAuth } from "@/context/auth-context";
import { useSaveForLater } from "@/context/save-for-later-context";
import { formatGBP } from "@/lib/utils";
import { EmptyCart } from "@/components/cart/empty-states";
import { CartUpsell, FreeShippingProgress } from "@/components/cart/cart-upsell";
import { SavedForLaterSection } from "@/components/cart/saved-for-later";
import { CartSavingsSummary } from "@/components/products/price-comparison";

interface VendorCart {
  vendor_id: number;
  vendor_name: string;
  min_order_value: number;
  items: any[];
  subtotal: number;
  meets_minimum: boolean;
}

export default function CartPage() {
  const { items, updateQuantity, removeFromCart, totalItems } = useCart();
  const { user } = useAuth();
  const { saveForLater } = useSaveForLater();
  const [removingItem, setRemovingItem] = useState<number | null>(null);

  // Calculate total locally to avoid sync issues
  const totalAmount = items.reduce((sum, item) => sum + ((item.product?.our_price || 0) * item.quantity), 0);

  // Group items by vendor
  const vendorCarts: VendorCart[] = Object.values(items.reduce((acc, item) => {
    if (!acc[item.vendor_id]) {
      acc[item.vendor_id] = {
        vendor_id: item.vendor_id,
        vendor_name: item.vendor_name || item.product?.vendor_name || "Unknown Vendor",
        min_order_value: (item.product?.min_group_qty || 0) * (item.product?.our_price || 0),
        items: [],
        subtotal: 0,
        meets_minimum: false // Will be calculated after subtotal is computed
      };
    }
    acc[item.vendor_id].items.push(item);
    acc[item.vendor_id].subtotal += (item.product?.our_price || 0) * item.quantity;
    return acc;
  }, {} as Record<number, VendorCart>));

  // Calculate meets_minimum for each vendor cart
  vendorCarts.forEach(cart => {
    cart.meets_minimum = cart.subtotal >= cart.min_order_value;
  });

  const checkoutableVendors = vendorCarts.filter(vc => vc.meets_minimum);
  const pendingCarts = vendorCarts.filter(vc => !vc.meets_minimum);
  const displayCarts = [...checkoutableVendors, ...pendingCarts];
  const totalSavings = 0; // Dynamic savings calculation could be added here

  const handleQuantityChange = (productId: number, newQuantity: number) => {
    updateQuantity(productId, newQuantity);
  };

  const handleRemoveItem = (productId: number) => {
    setRemovingItem(productId);
    setTimeout(() => {
      removeFromCart(productId);
      setRemovingItem(null);
    }, 300);
  };

  const checkoutSteps = [
    { label: "Cart", completed: true },
    { label: "Payment", completed: false }, // Swapped per user request
    { label: "Shipping", completed: false }, // Swapped per user request
    { label: "Confirm", completed: false },
  ];

  // Use user credit from auth context or fallback
  const creditLimit = user?.credit_limit || 50000;
  const creditUsed = user?.credit_used || 12500;
  const creditAvailable = creditLimit - creditUsed;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <Navbar />

      <main className="flex-1 container-width py-8 pt-24">
        {/* Breadcrumb */}
        <Breadcrumbs
          items={[{ label: "Products", href: "/products" }, { label: "Shopping Cart" }]}
          className="mb-6"
        />

        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-1">Shopping Cart</h1>
            <p className="text-slate-500 dark:text-slate-400">
              {totalItems} {totalItems === 1 ? "item" : "items"} from {vendorCarts.length} {vendorCarts.length === 1 ? "vendor" : "vendors"}
            </p>
          </div>

          {items.length > 0 && (
            <Link
              href="/products"
              className="inline-flex items-center gap-2 text-primary-600 hover:text-primary-700 font-medium transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Continue Shopping
            </Link>
          )}
        </div>

        {/* Checkout Progress */}
        {items.length > 0 && (
          <div className="mb-8 bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
            <StepProgress
              steps={checkoutSteps}
              currentStep={0}
            />
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items (grouped by vendor) */}
          <div className="lg:col-span-2 space-y-6">
            {items.length === 0 ? (
              <EmptyCart />
            ) : (
              displayCarts.map((vendorCart, index) => (
                <div key={vendorCart.vendor_id} className="space-y-4">
                  {index === 0 && vendorCart.meets_minimum && (
                    <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-600" /> Ready to Checkout</h2>
                  )}
                  {(!vendorCart.meets_minimum && (index === 0 || displayCarts[index - 1].meets_minimum)) && (
                    <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-4"><AlertCircle className="h-5 w-5 text-amber-600" /> Requires Action</h2>
                  )}
                  <div
                    className="card overflow-hidden animate-fade-in"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    {/* Vendor Header */}
                    <div className="bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-900 px-5 py-4 border-b border-slate-100 dark:border-slate-700">
                      <div className="flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-white dark:bg-slate-950 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800">
                            <Store className="h-5 w-5 text-primary-600" />
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white block">{vendorCart.vendor_name}</span>
                            {/* We don't have min_order_value on Product type easily yet, skipping strict display */}
                          </div>
                        </div>
                        {vendorCart.meets_minimum ? (
                          <span className="badge badge-success animate-scale-in">
                            <Check className="h-3 w-3" />
                            Ready to checkout
                          </span>
                        ) : (
                          <span className="badge badge-warning">
                            <AlertCircle className="h-3 w-3" />
                            Add more items
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Items */}
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                      {vendorCart.items.map((item) => (
                        <div
                          key={item.product_id}
                          className={cn(
                            "p-4 flex gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-all duration-300",
                            removingItem === item.product_id && "opacity-0 scale-95"
                          )}
                        >
                          <div className="w-20 h-20 relative rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 hover-lift">
                            <ImageWithFallback
                              src={item.product?.image_url || ''}
                              alt={item.product?.name || 'Product'}
                              fill
                              sizes="80px"
                              fallbackType="product"
                              className="object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <Link
                              href={`/products?vendor=${item.vendor_id}`} // Could be product detail link
                              className="font-medium text-slate-900 dark:text-white hover:text-primary-600 transition-colors line-clamp-2"
                            >
                              {item.product?.name || 'Unknown Product'}
                            </Link>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{formatGBP(item.product?.our_price || 0)} each</p>

                            <div className="mt-3 flex items-center gap-3">
                              {/* Quantity Selector */}
                              <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm">
                                <button
                                  onClick={() => handleQuantityChange(item.product_id, item.quantity - 1)}
                                  className="p-2.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors disabled:opacity-50"
                                  disabled={item.quantity <= 1}
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <span className="px-4 py-2 font-semibold text-slate-900 dark:text-white min-w-[3rem] text-center bg-slate-50 dark:bg-slate-800">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => handleQuantityChange(item.product_id, item.quantity + 1)}
                                  className="p-2.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>

                              {/* Remove Button */}
                              <button
                                onClick={() => handleRemoveItem(item.product_id)}
                                className="p-2.5 text-slate-400 hover:text-danger-600 hover:bg-danger-50 rounded-xl transition-all"
                                title="Remove item"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <span className="font-bold text-lg text-slate-900 dark:text-white">{formatGBP((item.product?.our_price || 0) * item.quantity)}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Vendor Subtotal & Checkout */}
                    <div className="bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-900 px-5 py-4 border-t border-slate-100 dark:border-slate-700">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-slate-600 dark:text-slate-400">Subtotal ({vendorCart.items.length} items)</span>
                        <span className="font-bold text-lg text-slate-900 dark:text-white">{formatGBP(vendorCart.subtotal)}</span>
                      </div>
                      {vendorCart.meets_minimum ? (
                        <>
                          <Link
                            href={`/checkout?vendor=${vendorCart.vendor_id}`}
                            className="btn btn-primary w-full justify-center group"
                          >
                            <span>Checkout with {vendorCart.vendor_name}</span>
                            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                          </Link>
                          <Link
                            href={`/checkout?vendor=${vendorCart.vendor_id}&express=true`}
                            className="btn btn-outline w-full justify-center group mt-2"
                          >
                            <Zap className="h-4 w-4 mr-2 text-yellow-500 fill-current" />
                            <span>Express Checkout</span>
                          </Link>
                        </>
                      ) : (
                        <Link
                          href={`/products?vendor=${vendorCart.vendor_id}`}
                          className="btn btn-secondary w-full justify-center"
                        >
                          <Plus className="h-4 w-4" />
                          Add more from {vendorCart.vendor_name}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}

            {/* Promo Code Section */}
            {items.length > 0 && (
              <div className="card p-5 animate-fade-in bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-3 mb-3">
                  <Gift className="h-5 w-5 text-primary-600" />
                  <span className="font-semibold text-slate-900 dark:text-white">Have a promo code?</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter code"
                    className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 dark:focus:ring-primary-900 transition-all"
                  />
                  <button className="btn btn-secondary px-6">
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Cart Summary */}
            <div className="card p-6 animate-fade-in bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-4">Order Summary</h3>

              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Subtotal ({totalItems} items)</span>
                  <span className="font-medium text-slate-900 dark:text-white">{formatGBP(totalAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Shipping</span>
                  <span className="text-accent-600 font-medium">Calculated at checkout</span>
                </div>
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between">
                    <span className="text-slate-900 dark:text-white font-semibold">Estimated Total</span>
                    <span className="font-bold text-2xl text-slate-900 dark:text-white">{formatGBP(totalAmount)}</span>
                  </div>
                </div>
              </div>

              {checkoutableVendors.length === 0 && items.length > 0 && (
                <p className="text-sm text-center text-slate-500 mt-4">
                  Please checkout with each vendor individually above.
                </p>
              )}
            </div>

            {/* Booker Savings Summary */}
            <CartSavingsSummary items={items} />

            {/* Trust Badges */}
            <div className="grid grid-cols-2 gap-3 animate-fade-in" style={{ animationDelay: "200ms" }}>
              <div className="flex items-center gap-2 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                <Shield className="h-5 w-5 text-accent-600 dark:text-accent-400" />
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Secure Payment</span>
              </div>
              <div className="flex items-center gap-2 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                <Truck className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Fast Delivery</span>
              </div>
              <div className="flex items-center gap-2 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                <Package className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Quality Products</span>
              </div>
              <div className="flex items-center gap-2 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                <Check className="h-5 w-5 text-green-600 dark:text-green-400" />
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Free Over £100</span>
              </div>
            </div>
          </div>
        </div>

        {/* Free Shipping Progress */}
        {items.length > 0 && (
          <FreeShippingProgress cartTotal={totalAmount} threshold={100} className="mt-8" />
        )}

        {/* Saved for Later Section */}
        <SavedForLaterSection className="mt-8" />

        {/* Upsell Section */}
        {items.length > 0 && (
          <CartUpsell cartTotal={totalAmount} className="mt-8" />
        )}
      </main>

      <Footer />
    </div>
  );
}
