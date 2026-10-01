"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  Home,
  Package,
  ShoppingCart,
  User,
  Settings,
  LogOut,
  ChevronRight,
  Search,
  Bell,
  Heart,
  HelpCircle,
  Store,
  TrendingUp,
  Tag,
  Truck,
} from "lucide-react";
import { createPortal } from "react-dom";
import { Logo } from "@/components/ui/logo";
import { AvatarImage } from "@/components/ui/image-with-fallback";
import { cn } from "@/lib/utils";

interface MobileNavProps {
  isLoggedIn?: boolean;
  cartCount?: number;
  notificationCount?: number;
  user?: {
    name: string;
    email: string;
    avatar?: string;
    role?: string;
  };
}

export function MobileNav({
  isLoggedIn = false,
  cartCount = 0,
  notificationCount = 0,
  user
}: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  // Handle mounting for portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Close drawer on route change
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const mainNavItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/products", label: "Products", icon: Package },
    { href: "/deals", label: "Hot Deals", icon: TrendingUp, badge: "New" },
    { href: "/vendors", label: "Vendors", icon: Store },
  ];

  const accountNavItems = isLoggedIn
    ? [
      {
        href: user?.role === "admin" ? "/admin" : user?.role === "seller" ? "/seller/dashboard" : user?.role === "driver" ? "/driver/dashboard" : "/dashboard",
        label: user?.role === "admin" ? "Admin Dashboard" : user?.role === "seller" ? "Seller Dashboard" : user?.role === "driver" ? "Driver Dashboard" : "Dashboard",
        icon: User
      },
      { href: "/cart", label: "Shopping Cart", icon: ShoppingCart, badge: cartCount > 0 ? cartCount : undefined },
      { href: "/wishlist", label: "Wishlist", icon: Heart },
      {
        href: user?.role === "seller" ? "/seller/settings/notifications" : "/dashboard/notifications",
        label: "Notifications",
        icon: Bell,
        badge: notificationCount > 0 ? notificationCount : undefined
      },
      { href: "/settings", label: "Settings", icon: Settings },
    ]
    : [
      { href: "/auth/login", label: "Login", icon: User },
      { href: "/auth/register", label: "Create Account", icon: User },
    ];

  const supportNavItems = [
    { href: "/help", label: "Help Center", icon: HelpCircle },
  ];

  // Portal content
  const startPortal = mounted ? document.body : null;

  return (
    <>
      {/* Hamburger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        aria-label="Open menu"
      >
        <Menu className="h-6 w-6 text-slate-700 dark:text-slate-200" />
      </button>

      {/* Drawer rendered via Portal */}
      {startPortal && createPortal(
        <>
          {/* Backdrop */}
          <div
            className={cn(
              "fixed inset-0 bg-black/60 backdrop-blur-sm z-[90] transition-opacity duration-300 lg:hidden",
              isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            )}
            onClick={() => setIsOpen(false)}
          />

          {/* Drawer */}
          <div
            className={cn(
              "fixed top-0 left-0 bottom-0 w-[85%] max-w-sm bg-white dark:bg-slate-950 z-[100] shadow-2xl transform transition-transform duration-300 ease-out lg:hidden border-r border-slate-100 dark:border-slate-800",
              isOpen ? "translate-x-0" : "-translate-x-full"
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800">
              <Link href="/" onClick={() => setIsOpen(false)}>
                <Logo />
              </Link>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 -mr-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Close menu"
              >
                <X className="h-6 w-6 text-slate-500 dark:text-slate-400" />
              </button>
            </div>

            {/* Search Bar */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search products..."
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border-0 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 text-slate-900 dark:text-white placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* User Section (if logged in) */}
            {isLoggedIn && user && (
              <div className="p-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 ring-2 ring-slate-100 dark:ring-slate-800">
                    <AvatarImage src={user.avatar} name={user.name} size="lg" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">{user.name}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Sections */}
            <div className="flex-1 overflow-y-auto py-4">
              {/* Main Navigation */}
              <nav className="px-4 mb-6">
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 px-3">
                  Browse
                </p>
                <ul className="space-y-1">
                  {mainNavItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setIsOpen(false)}
                          className={cn(
                            "flex items-center gap-3 px-3 py-3 rounded-xl transition-all",
                            isActive
                              ? "bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400"
                              : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                          )}
                        >
                          <item.icon className={cn(
                            "h-5 w-5",
                            isActive ? "text-primary-600 dark:text-primary-400" : "text-slate-400 dark:text-slate-500"
                          )} />
                          <span className="flex-1 font-medium">{item.label}</span>
                          {item.badge && (
                            <span className="px-2 py-0.5 text-xs font-semibold bg-accent-100 dark:bg-accent-900/30 text-accent-700 dark:text-accent-400 rounded-full">
                              {item.badge}
                            </span>
                          )}
                          <ChevronRight className={cn(
                            "h-4 w-4",
                            isActive ? "text-primary-400" : "text-slate-300 dark:text-slate-600"
                          )} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              {/* Account Navigation */}
              <nav className="px-4 mb-6">
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 px-3">
                  Account
                </p>
                <ul className="space-y-1">
                  {accountNavItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setIsOpen(false)}
                          className={cn(
                            "flex items-center gap-3 px-3 py-3 rounded-xl transition-all",
                            isActive
                              ? "bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400"
                              : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                          )}
                        >
                          <item.icon className={cn(
                            "h-5 w-5",
                            isActive ? "text-primary-600 dark:text-primary-400" : "text-slate-400 dark:text-slate-500"
                          )} />
                          <span className="flex-1 font-medium">{item.label}</span>
                          {item.badge && (
                            <span className="min-w-[1.25rem] h-5 px-1.5 flex items-center justify-center text-xs font-semibold bg-danger-500 text-white rounded-full">
                              {item.badge}
                            </span>
                          )}
                          <ChevronRight className={cn(
                            "h-4 w-4",
                            isActive ? "text-primary-400" : "text-slate-300 dark:text-slate-600"
                          )} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              {/* Support Navigation */}
              <nav className="px-4">
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 px-3">
                  Support
                </p>
                <ul className="space-y-1">
                  {supportNavItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setIsOpen(false)}
                          className={cn(
                            "flex items-center gap-3 px-3 py-3 rounded-xl transition-all",
                            isActive
                              ? "bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400"
                              : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                          )}
                        >
                          <item.icon className={cn(
                            "h-5 w-5",
                            isActive ? "text-primary-600 dark:text-primary-400" : "text-slate-400 dark:text-slate-500"
                          )} />
                          <span className="flex-1 font-medium">{item.label}</span>
                          <ChevronRight className={cn(
                            "h-4 w-4",
                            isActive ? "text-primary-400" : "text-slate-300 dark:text-slate-600"
                          )} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>

            {/* Footer / Logout */}
            {isLoggedIn && (
              <div className="p-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    // Add logout logic link here if simpler, or keep as button
                  }}
                  className="flex items-center gap-3 w-full px-3 py-3 text-danger-600 hover:text-danger-500 rounded-xl hover:bg-danger-50 dark:hover:bg-danger-900/10 transition-colors"
                >
                  <LogOut className="h-5 w-5" />
                  <span className="font-medium">Log Out</span>
                </button>
              </div>
            )}
          </div>
        </>,
        startPortal
      )}
    </>
  );
}

// Bottom Navigation for Mobile (Fixed)
export function MobileBottomNav({
  cartCount = 0,
  isLoggedIn = false,
  user
}: {
  cartCount?: number;
  isLoggedIn?: boolean;
  user?: { role?: string };
}) {
  const pathname = usePathname();

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/products", label: "Products", icon: Package },
    { href: "/cart", label: "Cart", icon: ShoppingCart, badge: cartCount },
    { href: isLoggedIn ? "/dashboard" : "/auth/login", label: isLoggedIn ? "Account" : "Login", icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 z-40 lg:hidden safe-area-bottom">
      <ul className="flex items-center justify-around py-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-colors relative",
                  isActive ? "text-primary-600" : "text-slate-500"
                )}
              >
                <div className="relative">
                  <item.icon className={cn(
                    "h-6 w-6 transition-transform",
                    isActive && "scale-110"
                  )} />
                  {item.badge && item.badge > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[1rem] h-4 px-1 flex items-center justify-center text-xs font-bold bg-danger-500 text-white rounded-full">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                </div>
                <span className={cn(
                  "text-xs font-medium",
                  isActive ? "text-primary-600" : "text-slate-500"
                )}>
                  {item.label}
                </span>
                {isActive && (
                  <span className="absolute -bottom-0.5 w-8 h-1 bg-primary-600 rounded-full" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
