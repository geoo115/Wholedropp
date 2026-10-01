import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShoppingCart, Package, ClipboardList, User, LogOut, Menu } from "lucide-react";
import { logout } from "@/lib/actions";

export default async function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Check authentication
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token");

  if (!token) {
    redirect("/auth/login");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Header */}
      <header className="lg:hidden bg-white border-b sticky top-0 z-20">
        <div className="flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-6 w-6 text-primary-600" />
            <span className="font-bold text-gray-900">BuyingGroup</span>
          </div>
          <button className="p-2 text-gray-500 hover:text-gray-700">
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r">
          <div className="flex items-center gap-2 h-16 px-6 border-b">
            <ShoppingCart className="h-6 w-6 text-primary-600" />
            <span className="font-bold text-gray-900">BuyingGroup</span>
          </div>

          <nav className="flex-1 px-4 py-6 space-y-1">
            <Link
              href="/shop"
              className="flex items-center gap-3 px-3 py-2 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Package className="h-5 w-5" />
              <span>Order Products</span>
            </Link>
            <Link
              href="/shop/orders"
              className="flex items-center gap-3 px-3 py-2 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <ClipboardList className="h-5 w-5" />
              <span>My Orders</span>
            </Link>
            <Link
              href="/shop/profile"
              className="flex items-center gap-3 px-3 py-2 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <User className="h-5 w-5" />
              <span>Profile</span>
            </Link>
          </nav>

          <div className="p-4 border-t">
            <form action={logout}>
              <button
                type="submit"
                className="flex items-center gap-3 px-3 py-2 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors w-full"
              >
                <LogOut className="h-5 w-5" />
                <span>Logout</span>
              </button>
            </form>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 lg:ml-64">
          {children}
        </main>
      </div>
    </div>
  );
}
