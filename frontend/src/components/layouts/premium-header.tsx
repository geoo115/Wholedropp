/**
 * Premium Header Component
 * 
 * Dashboard header with:
 * - Global search input
 * - Notification bell with unread count
 * - User profile dropdown
 * - Quick action buttons (role-specific)
 * - Glassmorphism background
 */

"use client";

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    Search,
    Bell,
    User,
    LogOut,
    Settings,
    ChevronDown,
    Menu,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';

interface PremiumHeaderProps {
    onMenuClick?: () => void;
    onSearchClick?: () => void;
    showSearch?: boolean;
    showNotifications?: boolean;
    className?: string;
}

export function PremiumHeader({
    onMenuClick,
    onSearchClick,
    showSearch = true,
    showNotifications = true,
    className = '',
}: PremiumHeaderProps) {
    const { user, logout } = useAuth();
    const router = useRouter();
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [unreadNotifications] = useState(3); // TODO: Get from API

    const handleLogout = async () => {
        await logout();
        router.push('/auth/login');
    };

    return (
        <header
            className={`
        sticky top-0 z-40 
        border-b border-slate-200/60 shadow-sm
        bg-white/80 backdrop-blur-md
        ${className}
      `}
            style={{ height: 'var(--dashboard-header-height, 64px)' }}
        >
            <div className="h-full px-4 lg:px-6 flex items-center justify-between gap-4">
                {/* Left Section */}
                <div className="flex items-center gap-4">
                    {/* Mobile Menu Button */}
                    <button
                        onClick={onMenuClick}
                        className="lg:hidden p-2 hover:bg-slate-100 rounded-lg transition-colors"
                        aria-label="Toggle menu"
                    >
                        <Menu className="h-5 w-5 text-slate-600" />
                    </button>

                    {/* Logo / Brand (placeholder for now) */}
                    <Link href="/dashboard" className="flex items-center gap-2">
                        <div className="font-bold text-xl text-primary-600">
                            MarketPlace
                        </div>
                    </Link>
                </div>

                {/* Center Section - Search */}
                {showSearch && (
                    <div className="hidden md:flex flex-1 max-w-2xl">
                        <button
                            onClick={onSearchClick}
                            className="
                w-full flex items-center gap-3 px-4 py-2
                bg-slate-50 hover:bg-slate-100
                border border-slate-200 rounded-xl
                transition-colors group
              "
                        >
                            <Search className="h-4 w-4 text-slate-400" />
                            <span className="text-sm text-slate-500 flex-1 text-left">
                                Search orders, products...
                            </span>
                            <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded">
                                <span className="text-xs">⌘</span>K
                            </kbd>
                        </button>
                    </div>
                )}

                {/* Right Section */}
                <div className="flex items-center gap-2">
                    {/* Search Button (Mobile) */}
                    {showSearch && (
                        <button
                            onClick={onSearchClick}
                            className="md:hidden p-2 hover:bg-slate-100 rounded-lg transition-colors"
                            aria-label="Search"
                        >
                            <Search className="h-5 w-5 text-slate-600" />
                        </button>
                    )}

                    {/* Notifications */}
                    {showNotifications && (
                        <button
                            className="relative p-2 hover:bg-slate-100 rounded-lg transition-colors"
                            aria-label="Notifications"
                        >
                            <Bell className="h-5 w-5 text-slate-600" />
                            {unreadNotifications > 0 && (
                                <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                                    {unreadNotifications}
                                </span>
                            )}
                        </button>
                    )}

                    {/* Profile Dropdown */}
                    <div className="relative">
                        <button
                            onClick={() => setShowProfileMenu(!showProfileMenu)}
                            className="flex items-center gap-2 px-3 py-2 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center">
                                <User className="h-4 w-4 text-primary-600" />
                            </div>
                            <div className="hidden sm:block text-left">
                                <div className="text-sm font-semibold text-slate-900">
                                    {user?.business_name || user?.email || 'User'}
                                </div>
                                <div className="text-xs text-slate-500 capitalize">
                                    {user?.role || 'Buyer'}
                                </div>
                            </div>
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                        </button>

                        {/* Dropdown Menu */}
                        {showProfileMenu && (
                            <>
                                <div
                                    className="fixed inset-0 z-10"
                                    onClick={() => setShowProfileMenu(false)}
                                />
                                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-20 animate-scale-in">
                                    <div className="p-3 border-b border-slate-100">
                                        <div className="font-semibold text-slate-900">
                                            {user?.business_name || user?.email}
                                        </div>
                                        <div className="text-sm text-slate-500">{user?.email}</div>
                                    </div>
                                    <div className="py-2">
                                        <Link
                                            href="/settings"
                                            className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 transition-colors"
                                            onClick={() => setShowProfileMenu(false)}
                                        >
                                            <Settings className="h-4 w-4 text-slate-600" />
                                            <span className="text-sm text-slate-700">Settings</span>
                                        </Link>
                                        <Link
                                            href="/settings/profile"
                                            className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 transition-colors"
                                            onClick={() => setShowProfileMenu(false)}
                                        >
                                            <User className="h-4 w-4 text-slate-600" />
                                            <span className="text-sm text-slate-700">Profile</span>
                                        </Link>
                                    </div>
                                    <div className="py-2 border-t border-slate-100">
                                        <button
                                            onClick={handleLogout}
                                            className="w-full flex items-center gap-3 px-4 py-2 hover:bg-red-50 transition-colors text-red-600"
                                        >
                                            <LogOut className="h-4 w-4" />
                                            <span className="text-sm font-medium">Logout</span>
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}
