"use client";

import { ReactNode, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Package,
    MapPin,
    DollarSign,
    TrendingUp,
    User,
    Settings,
    LogOut,
    Truck,
    Clock,
    CheckCircle2
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

interface DriverLayoutProps {
    children: ReactNode;
}

type MenuItem = {
    href: string;
    label: string;
    icon?: any;
};

const driverMenu: MenuItem[] = [
    { href: "/driver/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/driver/available-jobs", label: "Available Jobs", icon: Package },
    { href: "/driver/delivery", label: "My Deliveries", icon: Truck },
    { href: "/driver/map", label: "Map & Navigation", icon: MapPin },
    { href: "/driver/earnings", label: "Earnings", icon: DollarSign },
    { href: "/driver/analytics", label: "Analytics", icon: TrendingUp },
    { href: "/driver/performance", label: "Performance", icon: TrendingUp },
    { href: "/driver/profile", label: "My Profile", icon: User },
    { href: "/settings", label: "Settings", icon: Settings },
];

export default function DriverLayout({ children }: DriverLayoutProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [isMounted, setIsMounted] = useState(false);
    const [isOnline, setIsOnline] = useState(true);

    useEffect(() => {
        setIsMounted(true);

        // Monitor online/offline status
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    const handleSignOut = () => {
        document.cookie = "auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT";
        router.push("/auth/login");
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-800 font-sans">
            {/* Header */}
            <header className="bg-emerald-600 border-b border-emerald-700 sticky top-0 z-40 shadow-lg">
                <div className="container-width h-16 flex items-center justify-between">
                    <Link href="/driver/dashboard" className="flex items-center gap-2.5 group">
                        <div className="bg-white dark:bg-slate-900 p-1.5 rounded-lg">
                            <Truck className="h-6 w-6 text-emerald-600" />
                        </div>
                        <div className="hidden sm:flex flex-col">
                            <span className="text-white font-bold text-sm leading-none">Wholedropp</span>
                            <span className="text-emerald-100 text-xs font-medium">Driver Portal</span>
                        </div>
                    </Link>

                    <div className="flex items-center gap-4">
                        {/* Online Status Indicator */}
                        {!isOnline && (
                            <div className="flex items-center gap-2 px-3 py-1 bg-amber-500 text-white text-xs font-bold rounded-full">
                                <Clock className="h-3 w-3" />
                                Offline Mode
                            </div>
                        )}

                        <div className="flex items-center gap-3 pl-4 border-l border-emerald-500">
                            <div className="text-right hidden sm:block">
                                <p className="text-sm font-bold text-white leading-none">Driver</p>
                                <p className="text-xs text-emerald-100 mt-1 uppercase font-semibold">Active</p>
                            </div>
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white font-bold shadow-md">
                                D
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <div className="flex">
                {/* Sidebar */}
                <aside className="w-64 bg-white dark:bg-slate-900 border-r min-h-[calc(100vh-4rem)] sticky top-16 hidden lg:block overflow-y-auto max-h-[calc(100vh-4rem)] custom-scrollbar">
                    <nav className="p-4 space-y-1 pb-20">
                        {driverMenu.map((link) => {
                            const isActive =
                                pathname === link.href ||
                                (link.href !== "/driver/dashboard" && pathname.startsWith(link.href));

                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={cn(
                                        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                                        isActive
                                            ? "bg-emerald-50 text-emerald-700 font-semibold shadow-sm"
                                            : "text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800 hover:text-slate-900 dark:text-white"
                                    )}
                                >
                                    {link.icon && (
                                        <link.icon className={cn("h-4 w-4", isActive ? "text-emerald-600" : "text-slate-400")} />
                                    )}
                                    {link.label}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 dark:border-slate-800">
                        <button
                            onClick={handleSignOut}
                            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold text-rose-600 hover:bg-rose-50 w-full transition-colors group"
                        >
                            <LogOut className="h-5 w-5 text-rose-400 group-hover:text-rose-600" />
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
