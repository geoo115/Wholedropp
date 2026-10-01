'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Home, Search, ShoppingCart, Heart, User, Zap } from 'lucide-react';
import { useCart } from '@/context/cart-context';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';

export function MobileBottomNav() {
    const pathname = usePathname();
    const { totalItems } = useCart();
    const [scrolledDown, setScrolledDown] = useState(false);
    const [lastScrollY, setLastScrollY] = useState(0);
    const [isCartAnimating, setIsCartAnimating] = useState(false);

    // Hide nav on scroll down, show on scroll up (optional dynamic behavior)
    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY;
            if (currentScrollY > lastScrollY && currentScrollY > 100) {
                setScrolledDown(true);
            } else {
                setScrolledDown(false);
            }
            setLastScrollY(currentScrollY);
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, [lastScrollY]);

    // Animate cart badge on change
    useEffect(() => {
        if (totalItems > 0) {
            setIsCartAnimating(true);
            const timer = setTimeout(() => setIsCartAnimating(false), 300);
            return () => clearTimeout(timer);
        }
    }, [totalItems]);

    const navItems = [
        {
            href: '/',
            label: 'Home',
            icon: Home,
            isActive: pathname === '/',
        },
        {
            href: '/deals',
            label: 'Deals',
            icon: Zap,
            isActive: pathname === '/deals',
            isSpecial: true,
        },
        {
            href: '/products',
            label: 'Search',
            icon: Search,
            isActive: pathname.startsWith('/products') && pathname !== '/products/deals',
        },
        {
            href: '/cart',
            label: 'Cart',
            icon: ShoppingCart,
            badge: totalItems,
            isActive: pathname === '/cart',
        },
        {
            href: '/dashboard',
            label: 'Account',
            icon: User,
            isActive: pathname.startsWith('/dashboard') || pathname.startsWith('/settings'),
        },
    ];

    return (
        <div className={cn(
            "fixed bottom-0 left-0 right-0 z-50 pointer-events-none transition-transform duration-500 pb-safe",
            scrolledDown ? "translate-y-[120%]" : "translate-y-0"
        )}>
            <nav className="pointer-events-auto mx-4 mb-4 bg-white/90 backdrop-blur-xl border border-white/50 shadow-2xl shadow-indigo-500/10 rounded-2xl overflow-hidden">
                <div className="grid grid-cols-5 h-16 items-center">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    "flex flex-col items-center justify-center gap-1 relative transition-all duration-300 h-full",
                                    item.isActive
                                        ? "text-primary-600"
                                        : "text-slate-400 hover:text-slate-600 active:text-primary-600"
                                )}
                            >
                                {/* Active Background Glow */}
                                {item.isActive && (
                                    <div className="absolute inset-0 bg-gradient-to-t from-primary-500/10 to-transparent -z-10" />
                                )}

                                {/* Icon Wrapper */}
                                <div className="relative group">
                                    <div className={cn(
                                        "p-1.5 rounded-xl transition-all duration-300",
                                        item.isActive && "bg-primary-50",
                                        item.isSpecial && !item.isActive && "bg-orange-50 text-orange-500"
                                    )}>
                                        <Icon className={cn(
                                            "h-5 w-5 transition-transform duration-300",
                                            item.isActive && "scale-110",
                                            item.isSpecial && !item.isActive && "animate-pulse"
                                        )} strokeWidth={item.isActive ? 2.5 : 2} />
                                    </div>

                                    {/* Badge for Cart */}
                                    {item.badge !== undefined && item.badge > 0 && (
                                        <span className={cn(
                                            "absolute -top-1 -right-1 flex items-center justify-center min-w-[16px] h-[16px] px-0.5 text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-white shadow-sm transition-transform",
                                            isCartAnimating && "scale-125 bg-red-600"
                                        )}>
                                            {item.badge > 99 ? '99+' : item.badge}
                                        </span>
                                    )}
                                </div>

                                {/* Label */}
                                <span className={cn(
                                    "text-[10px] font-medium transition-all duration-300",
                                    item.isActive ? "translate-y-0 opacity-100" : "translate-y-1 opacity-80"
                                )}>
                                    {item.label}
                                </span>

                                {/* Active Dot Indicator */}
                                {item.isActive && (
                                    <div className="absolute bottom-1 w-1 h-1 bg-primary-600 rounded-full animate-fade-in" />
                                )}
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}
