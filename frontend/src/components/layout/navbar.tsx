"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";

import { Logo } from "@/components/ui/logo";
import { NotificationBadge } from "@/components/ui/badge";
import { AvatarImage } from "@/components/ui/image-with-fallback";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  Scan,
  ShoppingBag,
  ArrowRight,
  Store,
  ShoppingCart,
  User,
  Search,
  Bell,
  Settings,
  LogOut,
  LayoutDashboard,
  Heart,
  Package,
  CreditCard,
  HelpCircle,
  ChevronDown,
  Menu,
  X,
  Truck
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MobileNav } from "./mobile-nav";
import { MegaMenu } from "./mega-menu";
import { MiniCart } from "@/components/cart/mini-cart";
import { SearchAutocomplete } from "@/components/search/search-autocomplete";

import { useCart } from "@/context/cart-context";
import { useAuth } from "@/context/auth-context";
import { useNotifications } from "@/hooks/use-notifications";
import { api, Category } from "@/lib/api";

interface NavbarProps {
  variant?: "default" | "transparent";
  user?: {
    name: string;
    email?: string;
    role: "buyer" | "seller" | "driver" | "admin";
    avatar?: string;
  } | null;
  // cartCount is now optional and will be overridden by context if available
  cartCount?: number;
  notificationCount?: number;
}

export function Navbar({
  variant = "default",
  user: propUser,
  cartCount: propCartCount = 0,
  notificationCount = 0
}: NavbarProps) {
  const { totalItems } = useCart();
  const { user: authUser, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  // Combine prop user and auth context user
  const user = propUser || (authUser ? (() => {
    const emailName = authUser.email ? authUser.email.split('@')[0] : undefined;
    return {
      name: authUser.owner_name || authUser.business_name || emailName || "User",
      email: authUser.email,
      role: ((authUser.role === 'admin') ? 'admin' : (authUser.role === 'vendor' || authUser.role === 'seller' || (authUser.vendor_id && authUser.vendor_id > 0)) ? 'seller' : authUser.role === 'driver' ? 'driver' : 'buyer') as "buyer" | "seller" | "driver" | "admin",
      avatar: undefined,
    };
  })() : null);

  const cartCount = totalItems > 0 ? totalItems : propCartCount;

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const pathname = usePathname();
  const router = useRouter();
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  // Load categories for mega menu
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const response = await api.getCategories();
        if (response.success && response.data) {
          setCategories(response.data);
        }
      } catch (error) {
        console.error('Failed to load categories:', error);
      }
    };
    loadCategories();
  }, []);

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close dropdowns on route change
  useEffect(() => {
    setIsUserMenuOpen(false);
    setIsNotificationsOpen(false);
  }, [pathname]);

  const navLinks = [
    { href: "/products", label: "Catalog" },
    { href: "/deals", label: "Deals", badge: "Hot" },
    { href: "/vendors", label: "Vendors" },
    { href: "/about", label: "How it Works" },
  ];

  const userMenuItems = user?.role === "seller" ? [
    { href: "/seller/dashboard", label: "Seller Dashboard", icon: LayoutDashboard },
    { href: "/seller/products", label: "My Products", icon: Package },
    { href: "/seller/orders", label: "Orders", icon: ShoppingCart },
    { href: "/seller/payouts", label: "Payouts", icon: CreditCard },
    { href: "/settings", label: "Settings", icon: Settings },
  ] : user?.role === "driver" ? [
    { href: "/driver/dashboard", label: "Driver Dashboard", icon: LayoutDashboard },
    { href: "/driver/delivery", label: "My Deliveries", icon: Truck },
    { href: "/settings", label: "Settings", icon: Settings },
  ] : user?.role === "admin" ? [
    { href: "/admin", label: "Admin Dashboard", icon: LayoutDashboard },
    { href: "/admin/orders", label: "Manage Orders", icon: Package },
    { href: "/admin/users", label: "Manage Users", icon: User },
    { href: "/settings", label: "Settings", icon: Settings },
  ] : [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/orders", label: "My Orders", icon: Package },
    { href: "/wishlist", label: "Wishlist", icon: Heart },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <header className={cn(
      "fixed top-0 z-50 w-full transition-all duration-300",
      variant === "transparent" && !scrolled
        ? "bg-transparent border-b border-transparent"
        : "bg-white/90 dark:bg-slate-900/90 backdrop-blur-md backdrop-saturate-150 border-b border-slate-200/60 dark:border-slate-800/60 shadow-sm"
    )}>
      <div className="container-width h-full">
        <div className="flex h-16 sm:h-20 items-center justify-between gap-4">
          {/* Mobile Menu + Logo */}
          <div className="flex items-center gap-4 flex-shrink-0 h-full">
            <MobileNav
              isLoggedIn={!!user}
              cartCount={cartCount}
              notificationCount={notificationCount}
              user={user ? { name: user.name, email: user.email || "" } : undefined}
            />

            <Link href="/" className="flex items-center gap-3 group text-slate-900 dark:text-white h-full">
              <Logo size="md" />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 flex-shrink-0 h-full">
            {/* Mega Menu */}
            <MegaMenu categories={categories} />

            {navLinks.map((link) => {
              const isActive = pathname === link.href || pathname.startsWith(link.href + "/");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative flex items-center justify-center h-10 text-sm font-semibold tracking-tight rounded-full transition-all duration-200 group",
                    link.badge ? "pl-4 pr-8" : "px-4",
                    isActive
                      ? "text-white bg-gradient-to-r from-primary-600 to-primary-500 shadow-md shadow-primary-500/30"
                      : "text-slate-700 dark:text-white/90 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gradient-to-r hover:from-slate-50 hover:to-slate-100 dark:hover:from-slate-800 dark:hover:to-slate-700"
                  )}
                >
                  <span className="relative z-10 whitespace-nowrap">{link.label}</span>
                  {link.badge && (
                    <span className="absolute -top-1 -right-1 px-1.5 py-0.5 text-[9px] font-bold bg-gradient-to-r from-rose-500 to-orange-500 text-white rounded-full ring-2 ring-white shadow-lg animate-[pulse_2s_ease-in-out_infinite] z-20">
                      HOT
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute inset-0 bg-gradient-to-r from-primary-700 to-primary-600 opacity-0 group-hover:opacity-100 transition-opacity rounded-full -z-0" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Search Bar (Desktop) */}
          <div className="hidden md:flex flex-1 max-w-md items-center h-full">
            <SearchAutocomplete />
          </div>

          {/* Right side - Actions */}
          <div className="flex items-center gap-2 sm:gap-4 h-full">
            {/* Mobile Search - Opens autocomplete */}
            <div className="md:hidden">
              <button
                onClick={() => setIsSearchOpen(true)}
                className="w-10 h-10 flex items-center justify-center rounded-full text-slate-600 dark:text-white/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Search className="h-5 w-5" />
              </button>
            </div>

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Notifications */}
            {user && (
              <div className="relative flex items-center h-full" ref={notificationsRef}>
                <button
                  onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                  className="relative w-10 h-10 flex items-center justify-center rounded-full text-slate-600 dark:text-white/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all hover:text-primary-600 dark:hover:text-primary-400"
                >
                  <Bell className="h-5 w-5" />
                  <NotificationBadge
                    count={unreadCount}
                    className="absolute top-1.5 right-1.5 ring-2 ring-white animate-pulse bg-red-500"
                  />
                </button>

                {/* Notifications Dropdown */}
                {isNotificationsOpen && (
                  <div className="absolute right-0 top-full mt-3 w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-black/50 border border-slate-100 dark:border-slate-800 overflow-hidden animate-scale-in origin-top-right">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
                      <h3 className="font-semibold text-slate-900 dark:text-white">Notifications</h3>
                      {unreadCount > 0 && (
                        <button
                          onClick={() => markAllAsRead()}
                          className="text-xs font-medium text-primary-600 hover:text-primary-700"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto custom-scrollbar">
                      {notifications.length > 0 ? (
                        <div className="divide-y divide-slate-50">
                          {notifications.map((n) => (
                            <div
                              key={n.id}
                              onClick={() => {
                                if (!n.is_read) markAsRead(n.id);
                                if (n.link) router.push(n.link);
                                setIsNotificationsOpen(false);
                              }}
                              className={cn(
                                "px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer border-b border-slate-50 dark:border-slate-800 last:border-0",
                                !n.is_read && "bg-primary-50/30 dark:bg-primary-900/10"
                              )}
                            >
                              <div className="flex items-start gap-3">
                                <div className={cn(
                                  "w-2 h-2 mt-1.5 rounded-full flex-shrink-0",
                                  !n.is_read ? "bg-primary-500 ring-2 ring-primary-100" : "bg-slate-200"
                                )} />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-slate-900 dark:text-white">{n.title}</p>
                                  <p className="text-sm text-slate-500 dark:text-white/60 truncate">{n.message}</p>
                                  <p className="text-xs text-slate-500 dark:text-white/60 mt-1.5">
                                    {new Date(n.created_at).toLocaleString()}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="py-8 text-center text-slate-500">
                          <Bell className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                          <p className="text-sm">No new notifications</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mini Cart with Dropdown */}
            <MiniCart />

            {/* Divider */}
            <div className="hidden md:block w-px h-6 bg-slate-200 dark:bg-slate-800" />

            {user ? (
              /* Logged in state - User Menu */
              <div className="relative flex items-center h-full" ref={userMenuRef}>
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-3 pl-1 pr-2 py-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
                >
                  <div className="w-8 h-8 rounded-full ring-2 ring-white shadow-sm overflow-hidden flex-shrink-0">
                    <AvatarImage src={user.avatar} name={user.name} size="sm" />
                  </div>
                  <span className="hidden lg:block text-sm font-medium text-slate-700 dark:text-white/90 max-w-[100px] truncate">
                    {user.name}
                  </span>
                  <ChevronDown className={cn(
                    "hidden lg:block h-3.5 w-3.5 text-slate-500 transition-transform duration-200",
                    isUserMenuOpen && "rotate-180"
                  )} />
                </button>

                {/* User Dropdown */}
                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-3 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-black/50 border border-slate-100 dark:border-slate-800 overflow-hidden animate-scale-in origin-top-right">
                    <div className="px-5 py-4 border-b border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">{user.name}</p>
                      <p className="text-sm text-slate-500 dark:text-white/60 truncate">{user.email || "user@example.com"}</p>
                      <span className={cn(
                        "inline-block mt-2 px-2 py-0.5 text-xs font-medium rounded-full",
                        user.role === "seller"
                          ? "bg-accent-100 text-accent-700"
                          : user.role === "driver"
                            ? "bg-emerald-100 text-emerald-700"
                            : user.role === "admin"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-primary-100 text-primary-700"
                      )}>
                        {user.role === "seller" ? "Seller Account" : user.role === "driver" ? "Driver Account" : user.role === "admin" ? "Admin Account" : "Buyer Account"}
                      </span>
                    </div>

                    <div className="p-2 space-y-0.5">
                      {userMenuItems.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-white/80 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                        >
                          <item.icon className="h-4 w-4 text-slate-500" />
                          {item.label}
                        </Link>
                      ))}
                    </div>

                    <div className="p-2 border-t border-slate-50 dark:border-slate-800 mt-1">
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          logout();
                          router.push("/");
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-danger-600 rounded-xl hover:bg-danger-50 transition-colors"
                      >
                        <LogOut className="h-4 w-4" />
                        Log Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Logged out state */
              <div className="hidden md:flex items-center gap-2 h-full">
                <Link href="/auth/login" className="flex items-center justify-center px-5 h-10 text-sm font-medium text-slate-600 dark:text-white/80 dark:hover:text-white/60 dark:hover:text-white rounded-full hover:bg-slate-50 dark:hover:bg-slate-800 transition-all whitespace-nowrap">
                  Log in
                </Link>
                <Link href="/auth/register" className="flex items-center justify-center h-10 btn-primary rounded-full px-6 shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 whitespace-nowrap">
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search Modal */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-2xl mt-20 animate-in slide-in-from-top-4 duration-300">
            <SearchAutocomplete
              isMobile
              onClose={() => setIsSearchOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Barcode Scanner Modal */}
      {isScannerOpen && (
        <BarcodeScanner
          isOpen={true}
          onScan={(barcode) => {
            setIsScannerOpen(false);
            fetch(`/api/v1/products/barcode/${barcode}`)
              .then(res => {
                if (res.ok) return res.json();
                throw new Error("Product not found");
              })
              .then(product => {
                router.push(`/products/${product.id}`);
              })
              .catch(() => {
                alert("Product not found for barcode: " + barcode);
              });
          }}
          onClose={() => setIsScannerOpen(false)}
        />
      )}
    </header>
  );
}


// Lazy load SearchModal
const SearchModal = dynamic(() => import("@/components/search-modal").then(mod => mod.SearchModal), {
  ssr: false,
  loading: () => null,
});

// Lazy load BarcodeScanner
const BarcodeScanner = dynamic(() => import("@/components/barcode-scanner").then(mod => mod.BarcodeScanner), {
  ssr: false,
  loading: () => null,
});

