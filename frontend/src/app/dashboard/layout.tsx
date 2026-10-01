"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Logo } from "@/components/ui/logo";
import {
  LayoutDashboard, Package, CreditCard,
  RotateCcw, User, Settings, LogOut, HelpCircle, Gift, ShoppingCart, MessageSquare, Bell, Menu, X
} from "lucide-react";
import { useCart } from "@/context/cart-context";
import { cn } from "@/lib/utils";

interface DashboardLayoutProps {
  children: ReactNode;
}

const sidebarLinks = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/orders", label: "My Orders", icon: Package },
  { href: "/wishlist", label: "Wishlist", icon: Gift },
  { href: "/dashboard/lists", label: "Shopping Lists", icon: Package },
  { href: "/dashboard/alerts", label: "Price Alerts", icon: Bell },
  { href: "/dashboard/analytics", label: "Analytics", icon: LayoutDashboard },
  { href: "/dashboard/accounting", label: "Accounting", icon: CreditCard },
  { href: "/dashboard/refunds", label: "Refunds", icon: RotateCcw },
  { href: "/dashboard/messages", label: "Messages", icon: MessageSquare },
  { href: "/dashboard/integrations", label: "Integrations", icon: Settings },
  { href: "/dashboard/support", label: "Support", icon: HelpCircle },
  { href: "/dashboard/profile", label: "Profile", icon: User },
  { href: "/dashboard/referrals", label: "Referrals", icon: Gift },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const cartCount = totalItems;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (user) {
      const role = user.role as string;
      if (role === "vendor" || role === "seller") {
        router.replace("/seller/dashboard");
      }
    }
  }, [user, router]);

  const handleSignOut = () => {
    logout(); // Actually logout and clear session
  };

  const displayName = user?.owner_name || user?.business_name || user?.email?.split("@")[0] || "User";
  const initials = displayName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "U";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <header className="bg-white dark:bg-slate-900 border-b dark:border-slate-800 sticky top-0 z-40 shadow-sm">
        <div className="container-width h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>

            <Link href="/dashboard" className="flex items-center group">
              <Logo variant="dark" size="md" className="transition-transform group-hover:scale-105" />
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/products" className="text-sm font-medium text-slate-600 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 transition-colors hidden sm:block">
              Marketplace
            </Link>

            <Link
              href="/cart"
              className="relative p-2 rounded-full text-slate-500 hover:text-primary-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-primary-400 dark:hover:bg-slate-800 transition-all"
              title={`Cart (${cartCount} items)`}
            >
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[1.25rem] h-5 px-1 bg-amber-400 text-amber-900 text-xs font-bold rounded-full flex items-center justify-center shadow-sm border-2 border-white z-10">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>

            <Link href="/help" className="p-2 text-slate-500 hover:text-primary-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-primary-400 dark:hover:bg-slate-800 rounded-full transition-colors">
              <HelpCircle className="h-5 w-5" />
            </Link>

            {/* Notification Bell */}
            <button className="p-2 text-slate-500 hover:text-primary-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-primary-400 dark:hover:bg-slate-800 rounded-full transition-colors relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border border-white"></span>
            </button>

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1" />

            <Link
              href="/dashboard/profile"
              className="flex items-center gap-3 pl-2 hover:opacity-80 transition-opacity"
            >
              <div className="avatar h-9 w-9 bg-gradient-to-br from-primary-100 to-primary-200 text-primary-700 font-bold ring-2 ring-white shadow-sm">
                {initials}
              </div>
              <div className="hidden md:block text-left leading-tight">
                <span className="block text-sm font-semibold text-slate-900 dark:text-white">{displayName}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">Buyer Account</span>
              </div>
            </Link>

            {/* Logout Button */}
            <button
              onClick={handleSignOut}
              className="p-2 ml-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              title="Sign Out"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Menu Drawer */}
      <aside
        className={`
          fixed top-0 left-0 bottom-0 w-72 bg-white dark:bg-slate-900 z-50 transform transition-transform duration-300 ease-in-out lg:hidden overflow-y-auto
          ${mobileMenuOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"}
        `}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-8">
            <Logo variant="dark" size="md" />
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <nav className="space-y-1">
            {sidebarLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-primary-50 text-primary-700 shadow-sm border border-primary-100 dark:bg-primary-900/20 dark:text-primary-400 dark:border-primary-800"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  )}
                >
                  <link.icon className={cn("h-5 w-5", isActive ? "text-primary-600 dark:text-primary-400" : "text-slate-400")} />
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 pt-8 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={() => {
                handleSignOut();
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 w-full transition-colors group dark:text-slate-400 dark:hover:bg-rose-900/20"
            >
              <LogOut className="h-5 w-5 text-slate-400 group-hover:text-rose-500 dark:text-slate-500" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex px-0 sm:px-6 lg:px-8 mx-auto pt-6 gap-8">
        {/* Desktop Sidebar */}
        <aside className="w-64 hidden lg:block sticky top-24 h-[calc(100vh-8rem)]">
          <nav className="space-y-1">
            {sidebarLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-primary-50 text-primary-700 shadow-sm border border-primary-100 dark:bg-primary-900/20 dark:text-primary-400 dark:border-primary-800"
                      : "text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-sm dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  )}
                >
                  <link.icon className={cn("h-5 w-5", isActive ? "text-primary-600 dark:text-primary-400" : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300")} />
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 pt-8 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={handleSignOut}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 w-full transition-colors group dark:text-slate-400 dark:hover:bg-rose-900/20"
            >
              <LogOut className="h-5 w-5 text-slate-400 group-hover:text-rose-500 dark:text-slate-500" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 pb-12 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}