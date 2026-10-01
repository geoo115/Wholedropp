"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingCart,
  Package,
  Store,
  Star,
  Truck,
  Shield,
  Loader2,
  Check,
  Clock,
  CreditCard,
  CheckCircle2,
  Share2,
  Heart
} from "lucide-react";
import { api, Product, Vendor } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/context/cart-context";
import { useWishlist } from "@/context/wishlist-context";
import { VolumePricing } from "@/components/products/volume-pricing";
import { QuantitySelector } from "@/components/products/quantity-selector";
import { ImageGallery } from "@/components/products/image-gallery";
import { ProductReviews } from "@/components/products/product-reviews";
import { FrequentlyBoughtTogether } from "@/components/products/frequently-bought-together";
import { ProductRecommendations } from "@/components/products/product-recommendations";
import { addToRecentlyViewed, RecentlyViewedRail } from "@/components/products/recently-viewed";
import { SocialProofSection } from "@/components/products/social-proof";
import { StickyAddToCart } from "@/components/products/sticky-add-to-cart";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ImageZoomGallery } from "@/components/products/image-zoom-gallery";
import { EnhancedReviews } from "@/components/products/enhanced-reviews";
import { ProductFAQ, getDefaultFAQs } from "@/components/products/product-faq";
import { VendorTrustCard } from "@/components/products/vendor-trust-card";
import { PriceComparison } from "@/components/products/price-comparison";
import { VariantSelector } from "@/components/products/VariantSelector";
import { toast } from "sonner";
import { Variant } from "@/lib/api";

export default function ProductDetailPage() {
  const params = useParams();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const [product, setProduct] = useState<Product | null>(null);
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [activeTab, setActiveTab] = useState<"description" | "specs" | "reviews" | "faq" | "vendor">("description");

  useEffect(() => {
    async function fetchProduct() {
      if (params.id) {
        try {
          const res = await api.getProduct(Number(params.id));
          if (res.success && res.data) {
            setProduct(res.data);

            // Auto-select first variant if available
            if (res.data.variants && res.data.variants.length > 0) {
              const activeVariants = res.data.variants.filter(v => v.is_active);
              if (activeVariants.length > 0) {
                // Prefer in-stock variant
                const inStock = activeVariants.find(v => v.stock_qty > 0);
                setSelectedVariant(inStock || activeVariants[0]);
              }
            }

            setQuantity(res.data.min_group_qty || res.data.min_order_quantity || 1);

            // Track in recently viewed
            addToRecentlyViewed({
              id: res.data.id,
              name: res.data.name,
              price: res.data.our_price,
              image_url: res.data.image_url,
              vendor_name: res.data.vendor_name,
            });

            if (res.data.vendor_id) {
              const vendorRes = await api.getVendor(res.data.vendor_id);
              if (vendorRes.success && vendorRes.data) {
                setVendor(vendorRes.data);
              }
            }
          }
        } catch (err) {
          console.error("Failed to fetch product", err);
        } finally {
          setLoading(false);
        }
      }
    }
    fetchProduct();
  }, [params.id]);

  const handleAddToCart = async () => {
    if (!product) return;
    setAddingToCart(true);
    try {
      // Use selected variant if available
      const variantId = selectedVariant ? selectedVariant.id : undefined;

      await addToCart(product, quantity, variantId);
      setAddedToCart(true);
      toast.success(`${quantity}x ${selectedVariant ? selectedVariant.name : product.name} added to cart`);
      setTimeout(() => setAddedToCart(false), 2000);
    } catch (error) {
      console.error("Failed to add to cart:", error);
      toast.error("Please log in to add items to cart");
    } finally {
      setAddingToCart(false);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied to clipboard");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center">
          <Package className="h-16 w-16 text-slate-300 mb-4" />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">Product Not Found</h1>
          <p className="text-slate-500 dark:text-slate-400 mb-6">The product you&apos;re looking for doesn&apos;t exist.</p>
          <Link href="/products">
            <Button>Browse Products</Button>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const currentPrice = selectedVariant ? selectedVariant.price : product.our_price;
  const currentStock = selectedVariant ? selectedVariant.stock_qty : (product.stock_quantity || 0);

  const savingsPercent = product.benchmark_price > 0
    ? Math.round(((product.benchmark_price - currentPrice) / product.benchmark_price) * 100)
    : 0;

  const stock = currentStock;
  const stockPercent = Math.min((stock / 100) * 100, 100);
  const isLowStock = stock > 0 && stock < 20;

  // Generate mock gallery images
  const galleryImages = product.image_url ? [product.image_url] : [];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <Navbar />

      <main className="flex-1 py-8">
        <div className="container-width">
          {/* Breadcrumb Navigation */}
          <Breadcrumbs
            items={[
              { label: "Products", href: "/products" },
              ...(product.category_name
                ? [{ label: product.category_name, href: `/products?category=${product.category_name.toLowerCase()}` }]
                : []),
              { label: product.name },
            ]}
            className="mb-6"
          />

          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 mb-12">
            {/* Image Zoom Gallery */}
            <ImageZoomGallery
              images={galleryImages}
              productName={product.name}
            />

            {/* Product Info */}
            <div className="space-y-6">
              {/* Verified Badge & Actions */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Badge variant="success" className="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Verified Supplier
                  </Badge>
                  <span className="text-sm text-slate-400">SKU: {product.sku}</span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      toggleWishlist(product.id);
                      toast.success(isInWishlist(product.id) ? "Removed from wishlist" : "Added to wishlist");
                    }}
                  >
                    <Heart className={`h-4 w-4 ${isInWishlist(product.id) ? "fill-red-500 text-red-500" : ""}`} />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleShare}>
                    <Share2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Title */}
              <h1 className="text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white">{product.name}</h1>

              {/* Vendor */}
              {(vendor || product.vendor_name) && (
                <Link href={`/products?vendor=${product.vendor_id}`} className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                  <Store className="h-4 w-4" />
                  <span className="font-medium">{vendor?.name || product.vendor_name}</span>
                  {vendor?.rating && (
                    <span className="flex items-center gap-1 text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full text-slate-700 dark:text-slate-300">
                      <Star className="h-3.5 w-3.5 text-yellow-400 fill-current" />
                      {vendor.rating}
                    </span>
                  )}
                </Link>
              )}

              {/* Social Proof Indicators */}
              <SocialProofSection productId={product.id} stock={stock} />

              {/* Stock Indicator */}
              {stock > 0 && stock < 50 && (
                <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-sm font-medium ${isLowStock ? "text-red-600 dark:text-red-400" : "text-slate-700 dark:text-slate-300"}`}>
                        {isLowStock ? "Low Stock" : "In Stock"}: {stock} units
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isLowStock ? "bg-gradient-to-r from-red-400 to-orange-400" : "bg-gradient-to-r from-emerald-400 to-green-400"}`}
                        style={{ width: `${stockPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Pricing Box */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
                <div className="flex items-baseline gap-3 mb-2">
                  <span className="text-4xl font-bold text-primary-600 dark:text-primary-400">{formatGBP(currentPrice)}</span>
                  <span className="text-slate-500 dark:text-slate-400">per {product.unit}</span>
                </div>
                {product.vat_rate && product.vat_rate > 0 && (
                  <div className="text-sm text-slate-500 dark:text-slate-400 mb-2">
                    Includes VAT at {product.vat_rate}%
                  </div>
                )}
                {product.benchmark_price > currentPrice && (
                  <PriceComparison
                    ourPrice={currentPrice}
                    bookerPrice={product.benchmark_price}
                    variant="badge"
                    className="mt-2"
                  />
                )}
              </div>

              {/* Booker Price Comparison - Detailed */}
              <PriceComparison
                ourPrice={currentPrice}
                bookerPrice={product.benchmark_price}
                variant="detailed"
              />

              {/* Variant Selector */}
              {product.variants && product.variants.length > 0 && (
                <VariantSelector
                  variants={product.variants}
                  selectedVariant={selectedVariant}
                  onSelect={setSelectedVariant}
                />
              )}

              {/* Volume Pricing Table */}
              <VolumePricing
                basePrice={currentPrice}
                currentQuantity={quantity}
                onTierSelect={(qty) => setQuantity(qty)}
              />

              {/* Quantity Selector */}
              <QuantitySelector
                quantity={quantity}
                onChange={setQuantity}
                unitPrice={currentPrice}
                unitsPerCase={product.units_per_case || 12}
                minQuantity={product.min_group_qty || product.min_order_quantity || 1}
              />

              {/* Add to Cart Button */}
              <Button
                size="lg"
                className="w-full h-14 text-lg"
                onClick={handleAddToCart}
                disabled={addingToCart || addedToCart || stock === 0}
              >
                {addingToCart ? (
                  <Loader2 className="h-5 w-5 animate-spin mr-2" />
                ) : addedToCart ? (
                  <Check className="h-5 w-5 mr-2" />
                ) : (
                  <ShoppingCart className="h-5 w-5 mr-2" />
                )}
                {addedToCart ? "Added to Cart!" : stock === 0 ? "Out of Stock" : `Add ${quantity} to Cart`}
              </Button>

              {/* Trust Features */}
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                  <div className="p-2 bg-primary-50 dark:bg-primary-900/30 rounded-lg"><Truck className="h-5 w-5 text-primary-600 dark:text-primary-400" /></div>
                  <div><p className="font-medium text-slate-900 dark:text-white">Next-Day Delivery</p><p className="text-xs text-slate-400">Order by 2pm</p></div>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                  <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg"><CreditCard className="h-5 w-5 text-emerald-600 dark:text-emerald-400" /></div>
                  <div><p className="font-medium text-slate-900 dark:text-white">NET30 Terms</p><p className="text-xs text-slate-400">Pay later</p></div>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                  <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg"><Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" /></div>
                  <div><p className="font-medium text-slate-900 dark:text-white">Verified Supplier</p><p className="text-xs text-slate-400">Quality assured</p></div>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                  <div className="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-lg"><Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" /></div>
                  <div><p className="font-medium text-slate-900 dark:text-white">Fast Response</p><p className="text-xs text-slate-400">&lt; 1 hour</p></div>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs Section */}
          <div className="mb-8">
            <div className="border-b border-slate-200 dark:border-slate-800">
              <div className="flex gap-8">
                {[
                  { id: "description", label: "Description" },
                  { id: "specs", label: "Specifications" },
                  { id: "reviews", label: "Reviews" },
                  { id: "faq", label: "FAQ" },
                  { id: "vendor", label: "Supplier Info" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`pb-4 text-sm font-semibold border-b-2 transition-colors ${activeTab === tab.id
                      ? "border-primary-600 text-primary-600 dark:text-primary-400"
                      : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
                      }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="py-8">
              {activeTab === "description" && (
                <div className="prose prose-slate dark:prose-invert max-w-none">
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{product.description || "No description available for this product."}</p>
                </div>
              )}
              {activeTab === "specs" && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">SKU</span>
                    <span className="font-medium text-slate-900 dark:text-white">{product.sku}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Unit</span>
                    <span className="font-medium text-slate-900 dark:text-white">{product.unit}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Units per Case</span>
                    <span className="font-medium text-slate-900 dark:text-white">{product.units_per_case || 12}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Min Order</span>
                    <span className="font-medium text-slate-900 dark:text-white">{product.min_group_qty || product.min_order_quantity || 1}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Category</span>
                    <span className="font-medium text-slate-900 dark:text-white">{product.category_name || "N/A"}</span>
                  </div>
                </div>
              )}
              {activeTab === "reviews" && (
                <ProductReviews productId={product.id} />
              )}
              {activeTab === "vendor" && vendor && (
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-xl" />
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">{vendor.name}</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{vendor.description}</p>
                      <div className="flex gap-4 mt-3 text-sm">
                        <span className="flex items-center gap-1"><Star className="h-4 w-4 text-yellow-400 fill-current" />{vendor.rating}</span>
                        <span>{vendor.total_orders} orders</span>
                        <span>Min: {formatGBP(vendor.min_order_value)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Frequently Bought Together */}
          <div className="mb-12">
            <FrequentlyBoughtTogether currentProductId={product.id} />
          </div>

          {/* Recommendations */}
          <div className="mb-12">
            <ProductRecommendations currentProductId={product.id} />
          </div>
        </div>

        {/* Recently Viewed Rail */}
        <RecentlyViewedRail excludeProductId={product.id} className="border-t border-slate-200 dark:border-slate-800 mt-8" />
      </main>

      <Footer />

      {/* Mobile Sticky Add to Cart */}
      <StickyAddToCart
        productName={product.name}
        price={product.our_price}
        comparePrice={product.benchmark_price}
        isInStock={stock > 0}
        onAddToCart={handleAddToCart}
        isAdding={addingToCart}
        minQuantity={product.min_group_qty || product.min_order_quantity || 1}
      />
    </div>
  );
}
