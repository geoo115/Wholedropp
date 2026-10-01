"use client";

import Link from "next/link";
import { Eye, CheckCircle2, MessageCircle, Heart, Plus, Package, Sparkles, TrendingDown, ShoppingCart, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatGBP } from "@/lib/utils";
import { Product } from "@/lib/api";
import { useCart } from "@/context/cart-context";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { ChatDialog } from "@/components/chat-dialog";
import { useState, memo } from "react";
import { useWishlist } from "@/context/wishlist-context";
import { useComparison } from "@/context/comparison-context";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useHaptic } from "@/hooks/use-haptic";

interface ProductCardProps {
  product: Product;
  index?: number;
  onQuickView?: (product: Product) => void;
  showComparison?: boolean;
}

export const ProductCard = memo(function ProductCard({ product, index = 0, onQuickView, showComparison = false }: ProductCardProps) {
  const { addToCart, removeFromCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isInComparison, addToComparison, removeFromComparison, canAddMore } = useComparison();
  const { trigger: triggerHaptic } = useHaptic();
  const [showChat, setShowChat] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [showBulkButtons, setShowBulkButtons] = useState(false);

  const handleAddToCart = async (e: React.MouseEvent, qty: number = 1) => {
    e.preventDefault();
    e.stopPropagation();

    // OPTIMISTIC UI: Immediate visual feedback
    setIsAdded(true);
    setIsAdding(false); // Don't show loading state

    // Haptic feedback for mobile
    triggerHaptic('success');

    // Show success toast immediately
    toast.success(`${qty}x ${product.name} added to cart!`, {
      duration: 2000,
    });

    const apiProduct: Product = {
      ...product,
      stock_quantity: product.stock_quantity || 0,
      units_per_case: product.units_per_case || 1,
    };

    // Background API call
    try {
      addToCart(apiProduct, qty);

      // Reset visual state after animation
      setTimeout(() => setIsAdded(false), 2000);
    } catch (error) {
      // ROLLBACK on failure
      setIsAdded(false);
      removeFromCart(product.id);
      triggerHaptic('error');
      toast.error('Failed to add to cart. Please try again.', {
        duration: 3000,
      });
    }
  };

  // Calculate stock percentage for progress bar
  const stock = product.stock_quantity || 0;
  const maxStock = 100;
  const stockPercent = Math.min((stock / maxStock) * 100, 100);
  const isLowStock = stock > 0 && stock < 20;

  // Volume pricing check
  const hasVolumeDiscount = product.benchmark_price && product.our_price < product.benchmark_price;
  const savingsPercent = hasVolumeDiscount
    ? Math.round(((product.benchmark_price - product.our_price) / product.benchmark_price) * 100)
    : 0;

  const caseQty = product.units_per_case || 12;

  return (
    <>
      <div
        className="group relative bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-premium hover:shadow-premium-xl border border-slate-100/60 dark:border-slate-800 hover:border-primary-100 dark:hover:border-primary-900 transition-all duration-500 flex flex-col h-full hover:-translate-y-2"
        style={{ animationDelay: `${index * 50}ms` }}
        onMouseEnter={() => setShowBulkButtons(true)}
        onMouseLeave={() => setShowBulkButtons(false)}
      >
        {/* Comparison Checkbox - Floating (Always visible if needed) */}
        {showComparison && (
          <div className="absolute top-3 left-3 z-30">
            <label className="flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-full px-3 py-1.5 shadow-md cursor-pointer hover:bg-white dark:hover:bg-card-raised transition-all border border-slate-200/50 dark:border-slate-700/50 hover:border-primary-300 dark:hover:border-primary-700 group/compare selection:bg-transparent">
              <input
                type="checkbox"
                checked={isInComparison(product.id)}
                onChange={(e) => {
                  e.stopPropagation();
                  if (isInComparison(product.id)) {
                    removeFromComparison(product.id);
                  } else if (canAddMore) {
                    addToComparison(product.id);
                    toast.success('Added to comparison');
                  } else {
                    toast.error('Maximum 4 products for comparison');
                  }
                }}
                className={cn(
                  "w-4 h-4 rounded border-slate-300 focus:ring-primary-500 transition-colors",
                  isInComparison(product.id) ? "text-primary-600 bg-primary-50" : "text-slate-500"
                )}
                disabled={!canAddMore && !isInComparison(product.id)}
              />
              <span className="text-xs font-bold text-slate-600 dark:text-white/80 group-hover/compare:text-slate-900 dark:group-hover/compare:text-white">Compare</span>
            </label>
          </div>
        )}

        {/* Quick Actions - Floating Right */}
        <div className="absolute top-3 right-3 z-30 flex flex-col gap-2 translate-x-12 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-300 ease-out">
          <Button
            variant="secondary"
            size="sm"
            className="h-9 w-9 p-0 rounded-full shadow-lg bg-white/90 dark:bg-slate-900/90 backdrop-blur-md hover:bg-white dark:hover:bg-card-raised hover:text-primary-600 dark:hover:text-primary-400 text-slate-600 dark:text-white/60 border border-slate-100 dark:border-slate-800"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onQuickView?.(product); }}
            title="Quick View"
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="h-9 w-9 p-0 rounded-full shadow-lg bg-white/90 dark:bg-slate-900/90 backdrop-blur-md hover:bg-white dark:hover:bg-card-raised hover:text-red-500 text-slate-600 dark:text-white/60 border border-slate-100 dark:border-slate-800"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const wasInWishlist = isInWishlist(product.id);
              toggleWishlist(product.id);
              triggerHaptic(wasInWishlist ? 'light' : 'medium');
              toast.success(wasInWishlist ? 'Removed from wishlist' : 'Added to wishlist');
            }}
            title={isInWishlist(product.id) ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <Heart className={cn("h-4 w-4 transition-all duration-300", isInWishlist(product.id) && "fill-red-500 text-red-500 scale-110")} />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="h-9 w-9 p-0 rounded-full shadow-lg bg-white/90 dark:bg-slate-900/90 backdrop-blur-md hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400 text-slate-600 dark:text-white/60 border border-slate-100 dark:border-slate-800"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowChat(true); }}
            title="Message Seller"
          >
            <MessageCircle className="h-4 w-4" />
          </Button>
        </div>

        {/* Image Area */}
        <Link href={`/products/${product.id}`} className="block relative aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
          {/* Savings Badge - Top Right (Behind actions initially) */}
          {/* Savings / Clearance Badge - Top Right */}
          {(product.is_clearance || savingsPercent >= 10) && (
            <div className="absolute top-0 right-0 z-20">
              <div className={cn(
                "text-white text-[10px] font-bold px-2 py-1 rounded-bl-xl shadow-sm flex items-center gap-1",
                product.is_clearance ? "bg-red-600" : "bg-amber-500"
              )}>
                {product.is_clearance ? (
                  <>
                    <AlertTriangle className="h-3 w-3" />
                    CLEARANCE {product.discount_percent ? `-${product.discount_percent}%` : ''}
                  </>
                ) : (
                  `-${savingsPercent}%`
                )}
              </div>
            </div>
          )}

          <ImageWithFallback
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
            fallbackType="product"
            fallbackText={product.name}
          />

          {/* Dark Overlay on Hover */}
          <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {/* Stock Status Bar */}
          <div className="absolute bottom-0 left-0 right-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-2 border-t border-white/50 dark:border-slate-800/50 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-white/80">
            <span className="flex items-center gap-1.5">
              <div className={cn("w-1.5 h-1.5 rounded-full", stock > 0 ? "bg-emerald-500" : "bg-red-500")} />
              {stock > 0 ? `${stock} in stock` : "Out of stock"}
            </span>
            {stock > 0 && stock < 20 && (
              <span className="text-amber-600 font-bold">Low Stock</span>
            )}
          </div>
        </Link>

        {/* Content Area */}
        <div className="p-4 sm:p-5 flex-1 flex flex-col relative bg-white dark:bg-slate-900">
          {/* Vendor */}
          <Link
            href={`/products?vendor=${product.vendor_id}`}
            className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-white/60 hover:text-primary-600 dark:hover:text-primary-400 mb-2 flex items-center gap-1.5 w-fit"
            onClick={(e) => e.stopPropagation()}
          >
            <CheckCircle2 className="h-3 w-3 text-primary-500" />
            {product.vendor_name || `Vendor ${product.vendor_id}`}
          </Link>

          {/* Title */}
          <Link href={`/products/${product.id}`} className="group/title block mb-2">
            <h3 className="font-bold text-slate-900 dark:text-white leading-snug group-hover/title:text-primary-700 dark:group-hover/title:text-primary-400 transition-colors line-clamp-2 min-h-[2.5rem] text-[15px]">
              {product.name}
            </h3>
          </Link>

          {/* Footer - Price & Add */}
          <div className="mt-auto pt-4 border-t border-slate-50 dark:border-slate-800 flex flex-col gap-3">
            <div className="flex items-end justify-between">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-black text-slate-900 dark:text-white">{formatGBP(product.our_price)}</span>
                  {(product.original_price || hasVolumeDiscount) && (
                    <span className="text-sm text-slate-500 line-through decoration-slate-300">
                      {formatGBP(product.original_price || product.benchmark_price)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-white/60 font-medium">
                  <span>per {product.unit?.toLowerCase() || 'unit'}</span>
                  {caseQty > 1 && (
                    <>
                      <span className="w-1 h-1 bg-slate-300 dark:bg-slate-600 rounded-full" />
                      <span>{caseQty}/case</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Dynamic Action Area */}
            <div className="relative h-10">
              {/* Default Add Button */}
              <div className={cn(
                "absolute inset-0 transition-all duration-300 transform",
                showBulkButtons && !isAdded ? "translate-y-12 opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
              )}>
                {product.variants && product.variants.length > 0 ? (
                  <Link
                    href={`/products/${product.id}`}
                    className={cn(
                      "flex items-center justify-center gap-2 w-full h-10 font-bold rounded-xl shadow-sm hover:shadow-md transition-all",
                      "bg-slate-900 dark:bg-primary-600 hover:bg-primary-600 dark:hover:bg-primary-500 text-white"
                    )}
                  >
                    Select Options
                  </Link>
                ) : (
                  <Button
                    className={cn(
                      "w-full h-10 font-bold rounded-xl shadow-sm hover:shadow-md transition-all",
                      isAdded ? "bg-emerald-600 hover:bg-emerald-700" : "bg-slate-900 dark:bg-primary-600 hover:bg-primary-600 dark:hover:bg-primary-500 dark:text-white"
                    )}
                    onClick={(e) => handleAddToCart(e, 1)}
                    disabled={isAdding || stock === 0}
                  >
                    {isAdding ? (
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Adding...
                      </span>
                    ) : isAdded ? (
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        Added
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <ShoppingCart className="h-4 w-4" />
                        Add {formatGBP(product.our_price)}
                      </span>
                    )}
                  </Button>
                )}
              </div>

              {/* Bulk Options (Revealed on Hover) */}
              <div className={cn(
                "absolute inset-0 flex gap-2 transition-all duration-300 transform",
                showBulkButtons && !isAdded ? "translate-y-0 opacity-100" : "-translate-y-12 opacity-0 pointer-events-none"
              )}>
                <Button
                  variant="outline"
                  className="flex-1 h-10 px-0 rounded-xl border-slate-200 dark:border-slate-700 hover:border-primary-200 dark:hover:border-primary-800 hover:bg-primary-50 dark:hover:bg-primary-900/30 text-slate-600 dark:text-white/80 hover:text-primary-700 dark:hover:text-primary-400 bg-transparent"
                  onClick={(e) => handleAddToCart(e, 1)}
                >
                  1
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 h-10 px-0 rounded-xl border-slate-200 dark:border-slate-700 hover:border-primary-200 dark:hover:border-primary-800 hover:bg-primary-50 dark:hover:bg-primary-900/30 text-slate-600 dark:text-white/80 hover:text-primary-700 dark:hover:text-primary-400 bg-transparent"
                  onClick={(e) => handleAddToCart(e, 5)}
                >
                  5
                </Button>
                <Button
                  className="flex-[2] h-10 rounded-xl bg-slate-900 dark:bg-primary-600 hover:bg-primary-600 dark:hover:bg-primary-500 text-white font-bold"
                  onClick={(e) => handleAddToCart(e, caseQty)}
                >
                  <Package className="mr-1.5 h-3.5 w-3.5" />
                  Case
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ChatDialog
        isOpen={showChat}
        onClose={() => setShowChat(false)}
        partnerId={product.vendor_id}
        partnerName={product.vendor_name || "Seller"}
      />
    </>
  );
});
