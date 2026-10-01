import { getProducts, getCategories, getCurrentCycle, getCycleProgress } from "@/lib/actions";
import { CycleCountdown } from "@/components/cycle-countdown";
import { OrderForm } from "@/components/order-form";

export default async function ShopPage() {
  // Fetch data in parallel
  const [productsRes, categoriesRes, cycleRes] = await Promise.all([
    getProducts(),
    getCategories(),
    getCurrentCycle(),
  ]);

  const products = (productsRes.data || []) as {
    id: number;
    name: string;
    our_price: number;
    benchmark_price: number;
    min_group_qty: number;
    unit: string;
    image_url?: string;
    category_id?: number;
  }[];
  const categories = (categoriesRes.data || []) as { id: number; name: string }[];
  const cycle = cycleRes.data as {
    id: number;
    name: string;
    closes_at: string;
    total_orders?: number;
  } | undefined;

  // Get cycle progress
  let progress = null;
  if (cycle?.id) {
    const progressRes = await getCycleProgress(cycle.id);
    progress = progressRes.data as {
      product_status?: { product_id: number; current_qty: number; min_qty: number }[];
    } | undefined;
  }

  return (
    <div className="p-6 pb-24 lg:pb-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Place Your Order</h1>

        {/* Cycle Info */}
        {cycle && (
          <div className="mb-6">
            <CycleCountdown
              cycleName={cycle.name}
              closesAt={cycle.closes_at}
              totalOrders={cycle.total_orders || 0}
            />
          </div>
        )}

        {!cycle && (
          <div className="card p-6 text-center mb-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <p className="text-gray-600 dark:text-slate-400">
              No active buying cycle at the moment. Check back soon!
            </p>
          </div>
        )}

        {/* Order Form */}
        {cycle && (
          <OrderForm
            products={products}
            categories={categories}
            progress={progress?.product_status}
          />
        )}
      </div>
    </div>
  );
}
