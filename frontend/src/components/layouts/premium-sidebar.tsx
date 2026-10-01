/**
 * Premium Sidebar Component
 * 
 * Dashboard sidebar with:
 * - Collapsible sections
 * - Active route highlighting  
 * - Badge support for notifications/counts
 * - Icon + label design
 * - Smooth expand/collapse animations
 * - Mobile drawer behavior
 */

"use client";

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    Home,
    ShoppingBag,
    Package,
    FileText,
    Settings,
    TrendingUp,
    Users,
    Truck,
    DollarSign,
    BarChart3,
    Shield,
    ChevronRight,
    X,
} from 'lucide-react';
import { LucideIcon } from 'lucide-react';

interface NavItem {
    label: string;
    href: string;
    icon: LucideIcon;
    badge?: number | string;
    roles?: string[];
}

interface NavSection {
    title?: string;
    items: NavItem[];
}

interface PremiumSidebarProps {
    isOpen: boolean;
    onClose?: () => void;
    userRole?: string;
    className?: string;
}

export function PremiumSidebar({
    isOpen,
    onClose,
    userRole = 'buyer',
    className = '',
}: PremiumSidebarProps) {
    const pathname = usePathname();

    // Define navigation based on role
    const getNavSections = (): NavSection[] => {
        // Admin navigation
        if (userRole === 'admin') {
            return [
                {
                    items: [
                        { label: 'Dashboard', href: '/admin', icon: Home },
                        { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
                        { label: 'Revenue', href: '/admin/revenue', icon: DollarSign },
                    ],
                },
                {
                    title: 'Management',
                    items: [
                        { label: 'Users', href: '/admin/users', icon: Users },
                        { label: 'Vendors', href: '/admin/vendors', icon: Package },
                        { label: 'Drivers', href: '/admin/drivers', icon: Truck },
                    ],
                },
                {
                    title: 'System',
                    items: [
                        { label: 'Audit Logs', href: '/admin/audit-logs', icon: Shield },
                        { label: 'Settings', href: '/admin/settings', icon: Settings },
                    ],
                },
            ];
        }

        // Seller navigation
        if (userRole === 'seller' || userRole === 'vendor') {
            return [
                {
                    items: [
                        { label: 'Dashboard', href: '/seller/dashboard', icon: Home },
                        { label: 'Orders', href: '/seller/orders', icon: ShoppingBag, badge: 5 },
                        { label: 'Products', href: '/seller/products', icon: Package },
                    ],
                },
                {
                    title: 'Marketing',
                    items: [
                        { label: 'Coupons', href: '/seller/coupons', icon: TrendingUp },
                        { label: 'Referrals', href: '/seller/referrals', icon: Users },
                    ],
                },
                {
                    title: 'Account',
                    items: [
                        { label: 'Payouts', href: '/seller/payouts', icon: DollarSign },
                        { label: 'Settings', href: '/seller/settings', icon: Settings },
                    ],
                },
            ];
        }

        // Driver navigation
        if (userRole === 'driver') {
            return [
                {
                    items: [
                        { label: 'Dashboard', href: '/driver/dashboard', icon: Home },
                        { label: 'Deliveries', href: '/driver/deliveries', icon: Truck, badge: 2 },
                        { label: 'Earnings', href: '/driver/earnings', icon: DollarSign },
                    ],
                },
                {
                    title: 'Account',
                    items: [
                        { label: 'Settings', href: '/driver/settings', icon: Settings },
                    ],
                },
            ];
        }

        // Buyer navigation (default)
        return [
            {
                items: [
                    { label: 'Dashboard', href: '/dashboard', icon: Home },
                    { label: 'Shop', href: '/products', icon: ShoppingBag },
                    { label: 'Orders', href: '/dashboard/orders', icon: Package },
                ],
            },
            {
                title: 'Finance',
                items: [
                    { label: 'Accounting', href: '/dashboard/accounting', icon: FileText },
                    { label: 'Invoices', href: '/dashboard/invoices', icon: DollarSign },
                ],
            },
            {
                title: 'Account',
                items: [
                    { label: 'Settings', href: '/settings', icon: Settings },
                ],
            },
        ];
    };

    const navSections = getNavSections();

    const isActive = (href: string) => {
        if (href === '/dashboard' || href === '/admin' || href === '/seller/dashboard' || href === '/driver/dashboard') {
            return pathname === href;
        }
        return pathname?.startsWith(href);
    };

    const sidebarContent = (
        <div className="flex flex-col h-full bg-white">
            {/* Mobile Header */}
            <div className="lg:hidden flex items-center justify-between p-4 border-b border-slate-200">
                <div className="font-bold text-xl text-primary-600">Menu</div>
                <button
                    onClick={onClose}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                >
                    <X className="h-5 w-5 text-slate-600" />
                </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                {navSections.map((section, sectionIndex) => (
                    <div key={sectionIndex}>
                        {section.title && (
                            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 px-3">
                                {section.title}
                            </div>
                        )}
                        <div className="space-y-1">
                            {section.items.map((item) => {
                                const Icon = item.icon;
                                const active = isActive(item.href);

                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => onClose?.()}
                                        className={`
                      flex items-center gap-3 px-3 py-2.5 rounded-xl
                      transition-all duration-200
                      ${active
                                                ? 'bg-primary-50 text-primary-700 font-semibold shadow-sm'
                                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                            }
                    `}
                                    >
                                        <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-primary-600' : ''}`} />
                                        <span className="flex-1">{item.label}</span>
                                        {item.badge && (
                                            <span className={`
                        px-2 py-0.5 text-xs font-bold rounded-full
                        ${active
                                                    ? 'bg-primary-100 text-primary-700'
                                                    : 'bg-slate-100 text-slate-600'
                                                }
                      `}>
                                                {item.badge}
                                            </span>
                                        )}
                                        {active && (
                                            <div className="w-1 h-6 bg-primary-600 rounded-full" />
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200">
                <div className="text-xs text-slate-500 text-center">
                    © 2026 MarketPlace
                </div>
            </div>
        </div>
    );

    return (
        <>
            {/* Mobile Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
                    onClick={onClose}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`
          fixed lg:sticky top-0 left-0 z-40
          h-screen
          transition-transform duration-300 ease-premium
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${className}
        `}
                style={{ width: 'var(--dashboard-sidebar-width, 256px)' }}
            >
                {sidebarContent}
            </aside>
        </>
    );
}
