import { getMyOrders } from "@/lib/actions";
import Link from "next/link";
import { ClipboardList, ChevronRight, Package } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const dynamic = 'force-dynamic';

interface Order {
  id: number;
  order_number: string;
  status: string;
  total_amount: number;
  payment_status: string;
  created_at: string;
}

export default async function OrdersPage() {
  const ordersRes = await getMyOrders();
  const orders = (ordersRes.data || []) as Order[];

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

  return (
    <div className="p-6 pb-24 lg:pb-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <ClipboardList className="h-6 w-6 text-primary-600" />
          <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
        </div>

        {orders.length === 0 ? (
          <div className="card p-12 text-center">
            <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h2 className="text-lg font-medium text-gray-900 mb-2">No orders yet</h2>
            <p className="text-gray-500 mb-4">
              Start saving by placing your first order
            </p>
            <Link href="/shop" className="btn-primary">
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/shop/orders/${order.id}`}
                className="card p-4 flex items-center gap-4 hover:shadow-md transition-shadow"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-medium text-gray-900">
                      {order.order_number}
                    </span>
                    {getStatusBadge(order.status)}
                  </div>
                  <p className="text-sm text-gray-500">
                    {formatDistanceToNow(new Date(order.created_at), { addSuffix: true })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">
                    £{order.total_amount.toFixed(2)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {order.payment_status === "paid" ? "Paid" : "Payment Pending"}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-gray-400" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
