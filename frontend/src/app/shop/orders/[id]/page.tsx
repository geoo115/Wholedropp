import { getOrder, cancelOrder } from "@/lib/actions";
import Link from "next/link";
import { ArrowLeft, Package, MapPin, CreditCard, Clock, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { redirect } from "next/navigation";

interface OrderItem {
  id: number;
  product?: {
    name: string;
    sku: string;
  };
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface Order {
  id: number;
  order_number: string;
  status: string;
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  delivery_address?: string;
  delivery_notes?: string;
  items?: OrderItem[];
  created_at: string;
}

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const orderRes = await getOrder(parseInt(id));

  if (!orderRes.success || !orderRes.data) {
    redirect("/shop/orders");
  }

  const order = orderRes.data as Order;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pledged":
        return <span className="badge-warning">Pledged</span>;
      case "confirmed":
        return <span className="badge-primary">Confirmed</span>;
      case "paid":
        return <span className="badge-success">Paid</span>;
      case "delivered":
        return <span className="badge-success">Delivered</span>;
      case "cancelled":
        return <span className="badge-danger">Cancelled</span>;
      default:
        return <span className="badge-primary">{status}</span>;
    }
  };

  const canCancel = order.status === "pledged";

  async function handleCancel() {
    "use server";
    await cancelOrder(order.id);
    redirect("/shop/orders");
  }

  return (
    <div className="p-6 pb-24 lg:pb-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Link href="/shop/orders" className="text-gray-500 hover:text-gray-700">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">{order.order_number}</h1>
            <p className="text-sm text-gray-500">
              Placed on {format(new Date(order.created_at), "PPp")}
            </p>
          </div>
          <div className="ml-auto">{getStatusBadge(order.status)}</div>
        </div>

        {/* Status Info */}
        {order.status === "pledged" && (
          <div className="card bg-warning-50 border-warning-500 p-4 mb-6">
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-warning-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-warning-600">Order Pledged</p>
                <p className="text-sm text-warning-600/80">
                  Your order is being aggregated with others. It will be confirmed when the buying cycle closes.
                </p>
              </div>
            </div>
          </div>
        )}

        {order.status === "confirmed" && (
          <div className="card bg-primary-50 border-primary-500 p-4 mb-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-primary-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-primary-600">Order Confirmed</p>
                <p className="text-sm text-primary-600/80">
                  Your order has been confirmed and we're processing the master purchase order with our wholesaler.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Order Items */}
        <div className="card mb-6">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <Package className="h-5 w-5" />
              Order Items
            </h2>
          </div>
          <div className="divide-y">
            {order.items?.map((item) => (
              <div key={item.id} className="p-4 flex items-center gap-4">
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Package className="h-6 w-6 text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900">{item.product?.name}</p>
                  <p className="text-sm text-gray-500">
                    {item.quantity} × £{item.unit_price.toFixed(2)}
                  </p>
                </div>
                <p className="font-medium text-gray-900">
                  £{item.total_price.toFixed(2)}
                </p>
              </div>
            ))}
          </div>
          <div className="p-4 bg-gray-50 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal</span>
              <span>£{order.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Delivery</span>
              <span className="text-green-600">FREE</span>
            </div>
            <div className="flex justify-between text-lg font-bold border-t pt-2">
              <span>Total</span>
              <span className="text-primary-600">£{order.total_amount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Delivery Info */}
        <div className="card mb-6">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Delivery Address
            </h2>
          </div>
          <div className="p-4">
            <p className="text-gray-900">{order.delivery_address || "No address provided"}</p>
            {order.delivery_notes && (
              <p className="text-sm text-gray-500 mt-2">
                <strong>Notes:</strong> {order.delivery_notes}
              </p>
            )}
          </div>
        </div>

        {/* Payment Info */}
        <div className="card mb-6">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Payment
            </h2>
          </div>
          <div className="p-4 flex justify-between">
            <span className="text-gray-600">
              {order.payment_method === "cod" ? "Cash on Delivery" : order.payment_method}
            </span>
            <span className={order.payment_status === "paid" ? "text-green-600" : "text-warning-600"}>
              {order.payment_status === "paid" ? "Paid" : "Payment Pending"}
            </span>
          </div>
        </div>

        {/* Actions */}
        {canCancel && (
          <form action={handleCancel}>
            <button type="submit" className="btn-danger w-full py-3">
              Cancel Order
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
