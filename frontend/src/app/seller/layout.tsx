"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Wallet,
  Settings,
  Store,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Bell,
  Users,
  HelpCircle,
  MessageCircle,
  AlertCircle,
  Clock,
  CheckCircle2,
  TrendingUp,
  Megaphone,
  Tag
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Logo } from "@/components/ui/logo";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";

const navItems = [
  { href: "/seller/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/seller/products", label: "Products", icon: Package },
  { href: "/seller/inventory", label: "Inventory Alerts", icon: AlertCircle },
  { href: "/seller/marketing", label: "Marketing", icon: Megaphone },
  { href: "/seller/commissions", label: "Commissions", icon: Wallet }, // Added
  { href: "/seller/group-buys", label: "Group Buys", icon: Users }, // Added
  { href: "/seller/coupons", label: "Coupons", icon: Tag },
  { href: "/seller/messages", label: "Messages", icon: MessageCircle },
  { href: "/seller/orders", label: "Orders", icon: ShoppingBag },
  { href: "/seller/payouts", label: "Payouts", icon: Wallet },
  { href: "/seller/referrals", label: "Referrals", icon: Users },
];

interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  link?: string;
}

function NotificationDropdown() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [pendingOrders, setPendingOrders] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch notifications
    const fetchNotifications = async () => {
      try {
        setLoading(true);
        const response = await api.notifications.list();
        if (response.success && response.data) {
          const data = response.data as any;
          setNotifications(data.data || data || []);
        }
      } catch (error) {
        console.error('Failed to fetch notifications:', error);
      } finally {
        setLoading(false);
      }
    };

    // Fetch pending orders count
    const fetchPendingOrders = async () => {
      try {
        const response = await api.seller.getOrders();
        if (response.success && response.data) {
          const pending = (response.data as any[]).filter((o: any) => o.status === 'pending').length;
          setPendingOrders(pending);
        }
      } catch (error) {
        console.error('Failed to fetch orders:', error);
      }
    };

    if (open) {
      fetchNotifications();
      fetchPendingOrders();
    }
  }, [open]);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.is_read).length + pendingOrders;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:bg-slate-800 rounded-lg transition-colors"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-danger-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-50">
          {/* Header */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white">Notifications</h3>
            <Link href="/seller/settings/notifications" onClick={() => setOpen(false)}>
              <span className="text-xs text-primary-600 hover:underline">Settings</span>
            </Link>
          </div>

          {/* Pending Orders Alert */}
          {pendingOrders > 0 && (
            <Link href="/seller/orders?status=pending" onClick={() => setOpen(false)}>
              <div className="p-4 bg-amber-50 dark:bg-amber-900/10 border-b border-amber-100 dark:border-amber-900/20 flex items-center gap-3 hover:bg-amber-100 dark:hover:bg-amber-900/20 transition-colors">
                <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center">
                  <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="font-semibold text-amber-900 dark:text-amber-200">{pendingOrders} Pending Order{pendingOrders > 1 ? 's' : ''}</p>
                  <p className="text-xs text-amber-700 dark:text-amber-400">Waiting for your approval</p>
                </div>
              </div>
            </Link>
          )}

          {/* Notifications List */}
          <div className="max-h-[300px] overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center">
                <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto" />
              </div>
            ) : notifications.length > 0 ? (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 border-b border-slate-50 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800 transition-colors cursor-pointer ${!notification.is_read ? 'bg-blue-50/50' : ''
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${notification.type === 'order' ? 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400' :
                      notification.type === 'alert' ? 'bg-amber-100 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400' :
                        'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                      }`}>
                      {notification.type === 'order' ? <ShoppingBag className="h-4 w-4" /> :
                        notification.type === 'alert' ? <AlertCircle className="h-4 w-4" /> :
                          <Bell className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 dark:text-white text-sm truncate">{notification.title}</p>
                      <p className="text-xs text-slate-500 truncate">{notification.message}</p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {new Date(notification.created_at).toLocaleDateString('en-GB', {
                          day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            ) : pendingOrders === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">All caught up!</p>
              </div>
            ) : null}
          </div>

          {/* Footer */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800 border-t border-slate-100 dark:border-slate-800 dark:border-slate-800">
            <Link
              href="/seller/orders"
              onClick={() => setOpen(false)}
              className="block text-center text-sm font-medium text-primary-600 hover:text-primary-700"
            >
              View All Orders →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-800">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 z-50 h-full w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 
        transform transition-transform duration-300 ease-out
        lg:translate-x-0 shadow-xl lg:shadow-none
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100 dark:border-slate-800 dark:border-slate-800">
          <Link href="/seller/dashboard" className="flex items-center gap-2">
            <div className="p-2 bg-accent-100 rounded-lg">
              <Store className="h-5 w-5 text-accent-600" />
            </div>
            <span className="font-bold text-slate-900 dark:text-white">Seller Portal</span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                  transition-all duration-200
                  ${isActive
                    ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }
                `}
              >
                <item.icon className={`h-5 w-5 ${isActive ? 'text-primary-600' : ''}`} />
                {item.label}
                {isActive && <ChevronRight className="h-4 w-4 ml-auto text-primary-400" />}
              </Link>
            );
          })}
        </nav>

        {/* Bottom section */}
        <div className="absolute bottom-0 left-0 right-0 p-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
          <Link
            href="/seller/settings"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <Settings className="h-5 w-5" />
            Settings
          </Link>
          <Link
            href="/help"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800 hover:text-slate-900 transition-colors"
          >
            <HelpCircle className="h-5 w-5" />
            Help Center
          </Link>

          <button
            onClick={() => {
              logout();
              router.push('/');
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-danger-600 hover:bg-danger-50 transition-colors mt-1"
          >
            <LogOut className="h-5 w-5" />
            Log Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center px-4 sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 dark:bg-slate-800 rounded-lg transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/" className="ml-3 flex items-center" aria-label="Go to home">
            <span className="block sm:hidden">
              <Logo className="text-slate-900 dark:text-white" collapsed={true} />
            </span>
            <span className="hidden sm:block">
              <Logo className="text-slate-900 dark:text-white" collapsed={false} />
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-3">
            {/* Notifications Dropdown */}
            <NotificationDropdown />

            <div className="w-px h-8 bg-slate-200" />

            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-slate-900 dark:text-white">{user?.name || "Vendor"}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email || "vendor@example.com"}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center shadow-soft">
                <span className="text-white font-semibold text-sm">{(user?.name || "V").charAt(0).toUpperCase()}</span>
              </div>

              <button
                onClick={() => {
                  logout();
                  router.push('/');
                }}
                className="p-2 text-slate-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                title="Log Out"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
