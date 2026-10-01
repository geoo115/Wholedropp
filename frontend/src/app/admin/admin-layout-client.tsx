"use client";

import { ReactNode, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Settings,
  LogOut,
  ShieldCheck,
  Package,
  Store,
  Ticket,
  AlertTriangle,
  Loader2,
  MessageSquare,
  Wallet,
  TrendingUp,
  Bell,
  Menu,
  X
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import { api, User } from "@/lib/api";

interface AdminLayoutProps {
  children: ReactNode;
}

type MenuItem = {
  href: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
};

type MenuSection = {
  title: string;
  items: MenuItem[];
};

const adminMenu: MenuSection[] = [
  {
    title: "Main",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    ]
  },
  {
    title: "Catalog",
    items: [
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Categories", icon: Store },
      { href: "/admin/vendors", label: "Vendors", icon: Users },
    ]
  },
  {
    title: "Finance",
    items: [
      { href: "/admin/commissions", label: "Commissions", icon: Wallet },
      { href: "/admin/revenue", label: "Revenue", icon: TrendingUp },
    ]
  },
  {
    title: "Orders",
    items: [
      { href: "/admin/orders", label: "All Orders", icon: ShoppingCart },
      { href: "/admin/disputes", label: "Disputes", icon: AlertTriangle },
    ]
  },
  {
    title: "Users",
    items: [
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/messages", label: "Messages", icon: MessageSquare },
      { href: "/admin/support/all-tickets", label: "Support", icon: Ticket },
    ]
  },
  {
    title: "Settings",
    items: [
      { href: "/admin/analytics", label: "Analytics", icon: LayoutDashboard },
      { href: "/admin/audit-logs", label: "Audit Logs", icon: ShieldCheck },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ]
  }
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [userLoading, setUserLoading] = useState(true);
  const [isMounted, setIsMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    // Fetch current user
    const fetchUser = async () => {
      try {
        const res = await api.getProfile();
        if (res.success && res.data) {
          setUser(res.data);
        }
      } catch (err) {
        console.error("Failed to fetch user profile:", err);
      } finally {
        setUserLoading(false);
      }
    };
    fetchUser();
  }, []);

  // Get user display name and initials
  const getUserDisplayName = () => {
    if (!user) return "Admin";
    return user.owner_name || user.business_name || user.email?.split("@")[0] || "Admin";
  };

  const getUserInitials = () => {
    const name = getUserDisplayName();
    const parts = name.split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getRoleLabel = () => {
    if (!user) return "Admin";
    if (user.is_admin) return "Super Admin";
    return user.role === "admin" ? "Administrator" : user.role?.charAt(0).toUpperCase() + user.role?.slice(1) || "Admin";
  };

  const handleSignOut = () => {
    // Clear cookies/tokens
    document.cookie = "auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT";
    router.push("/auth/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
      {/* Header */}
      <header className="bg-white dark:bg-slate-900 border-b dark:border-slate-800 sticky top-0 z-40">
        <div className="h-14 px-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mobile hamburger menu */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href="/admin" className="flex items-center gap-3">
              <Logo />
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 bg-emerald-50 dark:bg-emerald-900/30 rounded text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide border border-emerald-100 dark:border-emerald-800">
                <ShieldCheck className="h-3 w-3" />
                Admin
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Bell */}
            <button className="p-2 text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg transition-colors relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border border-white dark:border-slate-900"></span>
            </button>

            {userLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
            ) : (
              <>
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{getUserDisplayName()}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{getRoleLabel()}</p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-emerald-600 dark:bg-emerald-500 flex items-center justify-center text-white text-xs font-semibold">
                  {getUserInitials()}
                </div>

                {/* Logout Button */}
                <button
                  onClick={handleSignOut}
                  className="p-2 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside className={`
          fixed top-14 left-0 z-50 h-[calc(100vh-3.5rem)] w-56 bg-white dark:bg-slate-900 border-r dark:border-slate-800
          transform transition-transform duration-300 ease-out
          lg:translate-x-0 lg:sticky lg:flex flex-col shadow-xl lg:shadow-none
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
          <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
            {adminMenu.map((section) => (
              <div key={section.title}>
                {section.title !== "Main" && (
                  <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 px-3">
                    {section.title}
                  </p>
                )}
                <div className="space-y-0.5">
                  {section.items.map((link) => {
                    const isActive = pathname === link.href || (link.href !== "/admin" && pathname.startsWith(link.href));
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        className={cn(
                          "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all",
                          isActive
                            ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-medium"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                        )}
                      >
                        {link.icon && (
                          <link.icon className={cn("h-4 w-4", isActive ? "text-emerald-600 dark:text-emerald-500" : "text-slate-400 dark:text-slate-500")} />
                        )}
                        {link.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Sign Out */}
          <div className="p-3 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:text-rose-600 dark:hover:text-rose-400 w-full transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 md:p-8 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
