"use client";

import { useState } from "react";
import { createOrder } from "@/lib/actions";
import { Package, Plus, Minus, ShoppingCart, Trash2 } from "lucide-react";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";

interface Product {
  id: number;
  name: string;
  our_price: number;
  benchmark_price: number;
  min_group_qty: number;
  unit: string;
  image_url?: string;
  category_id?: number;
}

interface Category {
  id: number;
  name: string;
}

interface ProductProgress {
  product_id: number;
  current_qty: number;
  min_qty: number;
}

interface OrderFormProps {
  products: Product[];
  categories: Category[];
  progress?: ProductProgress[];
}

interface CartItem {
  product: Product;
  quantity: number;
}

export function OrderForm({ products, categories, progress }: OrderFormProps) {
  const [cart, setCart] = useState<Map<number, CartItem>>(new Map());
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const filteredProducts = selectedCategory
    ? products.filter((p) => p.category_id === selectedCategory)
    : products;

  const addToCart = (product: Product) => {
    const newCart = new Map(cart);
    const existing = newCart.get(product.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      newCart.set(product.id, { product, quantity: 1 });
    }
    setCart(newCart);
  };

  const updateQuantity = (productId: number, delta: number) => {
    const newCart = new Map(cart);
    const item = newCart.get(productId);
    if (item) {
      item.quantity = Math.max(0, item.quantity + delta);
      if (item.quantity === 0) {
        newCart.delete(productId);
      }
    }
    setCart(newCart);
  };

  const removeFromCart = (productId: number) => {
    const newCart = new Map(cart);
    newCart.delete(productId);
    setCart(newCart);
  };

  const cartItems = Array.from(cart.values());
  const subtotal = cartItems.reduce((sum, item) => sum + item.product.our_price * item.quantity, 0);
  const savings = cartItems.reduce(
    (sum, item) => sum + (item.product.benchmark_price - item.product.our_price) * item.quantity,
    0
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) return;

    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.set(
      "items",
      JSON.stringify(cartItems.map((item) => ({ product_id: item.product.id, quantity: item.quantity })))
    );
    formData.set("delivery_address", deliveryAddress);
    formData.set("delivery_notes", deliveryNotes);
    formData.set("payment_method", "credit_line");

    const result = await createOrder(formData);

    if (!result.success) {
      setError(result.error || "Failed to create order");
      setLoading(false);
    }
  };

  const getProductProgress = (productId: number) => {
    return progress?.find((p) => p.product_id === productId);
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Product List */}
      <div className="lg:col-span-2">
        {/* Category Filter */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-colors ${selectedCategory === null
              ? "bg-primary-600 text-white"
              : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-colors ${selectedCategory === cat.id
                ? "bg-primary-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
                }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Products */}
        <div className="space-y-3">
          {filteredProducts.map((product) => {
            const cartItem = cart.get(product.id);
            const productProgress = getProductProgress(product.id);
            const progressPct = productProgress
              ? Math.min((productProgress.current_qty / productProgress.min_qty) * 100, 100)
              : 0;

            return (
              <div key={product.id} className="card p-4">
                <div className="flex items-start gap-4">
                  <div className="relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                    {product.image_url ? (
                      <ImageWithFallback
                        src={product.image_url}
                        alt={product.name}
                        fill
                        className="object-cover"
                        fallbackText={product.name.substring(0, 2).toUpperCase()}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="h-8 w-8 text-gray-400" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">{product.name}</h3>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-lg font-bold text-primary-600">
                        £{product.our_price.toFixed(2)}
                      </span>
                      <span className="text-sm text-gray-400 line-through">
                        £{product.benchmark_price.toFixed(2)}
                      </span>
                      <span className="text-xs text-gray-500">per {product.unit}</span>
                    </div>
                    {productProgress && (
                      <div className="mt-2">
                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                          <span>{productProgress.current_qty} ordered</span>
                          <span>{productProgress.min_qty} needed</span>
                        </div>
                        <div className="bg-gray-200 rounded-full h-1.5">
                          <div
                            className="bg-primary-600 h-1.5 rounded-full"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex-shrink-0">
                    {cartItem ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(product.id, -1)}
                          className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-8 text-center font-medium">{cartItem.quantity}</span>
                        <button
                          onClick={() => updateQuantity(product.id, 1)}
                          className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center hover:bg-primary-200 text-primary-600"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => addToCart(product)}
                        className="btn-primary py-2 px-4"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cart */}
      <div className="lg:col-span-1">
        <div className="card p-4 sticky top-24">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Your Order
          </h2>

          {error && (
            <div className="bg-danger-50 text-danger-600 px-3 py-2 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          {cartItems.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Your cart is empty</p>
          ) : (
            <>
              <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                {cartItems.map((item) => (
                  <div key={item.product.id} className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {item.quantity} × £{item.product.our_price.toFixed(2)}
                      </p>
                    </div>
                    <p className="text-sm font-medium">
                      £{(item.product.our_price * item.quantity).toFixed(2)}
                    </p>
                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      className="text-gray-400 hover:text-danger-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">£{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-green-600">
                  <span>You Save</span>
                  <span className="font-medium">£{savings.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Delivery</span>
                  <span className="font-medium text-green-600">FREE</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>Total</span>
                  <span className="text-primary-600">£{subtotal.toFixed(2)}</span>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Delivery Address
                  </label>
                  <textarea
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="input text-sm"
                    rows={2}
                    placeholder="Your shop address"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Delivery Notes (optional)
                  </label>
                  <input
                    type="text"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    className="input text-sm"
                    placeholder="e.g. Ring doorbell"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || cartItems.length === 0}
                  className="btn-primary w-full py-3"
                >
                  {loading ? "Placing Order..." : "Place Order (Credit Line)"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
