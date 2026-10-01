/**
 * Command Palette Component
 * 
 * Cmd+K global command palette with:
 * - Fuzzy search through actions
 * - Role-based command filtering
 * - Keyboard navigation
 * - Recent actions
 * - Quick links to pages
 */

"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
    Search,
    Home,
    ShoppingBag,
    Users,
    Package,
    Settings,
    FileText,
    TrendingUp,
    Truck,
    DollarSign,
    X,
} from 'lucide-react';

interface Command {
    id: string;
    label: string;
    description?: string;
    icon?: React.ComponentType<{ className?: string }>;
    action: () => void;
    keywords?: string[];
    roles?: string[]; // Which roles can see this command
}

interface CommandPaletteProps {
    isOpen: boolean;
    onClose: () => void;
    userRole?: string;
}

export function CommandPalette({ isOpen, onClose, userRole = 'buyer' }: CommandPaletteProps) {
    const router = useRouter();
    const [search, setSearch] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);

    // Define all available commands
    const allCommands: Command[] = useMemo(() => [
        // Universal commands
        {
            id: 'home',
            label: 'Go to Dashboard',
            icon: Home,
            action: () => router.push('/dashboard'),
            keywords: ['home', 'dashboard', 'main'],
        },
        {
            id: 'settings',
            label: 'Settings',
            icon: Settings,
            action: () => router.push('/settings'),
            keywords: ['settings', 'preferences', 'config'],
        },

        // Buyer commands
        {
            id: 'new-order',
            label: 'New Order',
            description: 'Create a new order',
            icon: ShoppingBag,
            action: () => router.push('/products'),
            keywords: ['order', 'buy', 'purchase', 'shop'],
            roles: ['buyer'],
        },
        {
            id: 'orders',
            label: 'View Orders',
            icon: Package,
            action: () => router.push('/dashboard/orders'),
            keywords: ['orders', 'purchases', 'history'],
            roles: ['buyer'],
        },
        {
            id: 'accounting',
            label: 'Accounting',
            icon: FileText,
            action: () => router.push('/dashboard/accounting'),
            keywords: ['accounting', 'finance', 'expenses'],
            roles: ['buyer'],
        },

        // Admin commands
        {
            id: 'admin-dashboard',
            label: 'Admin Dashboard',
            icon: TrendingUp,
            action: () => router.push('/admin'),
            keywords: ['admin', 'analytics', 'overview'],
            roles: ['admin'],
        },
        {
            id: 'users',
            label: 'Manage Users',
            icon: Users,
            action: () => router.push('/admin/users'),
            keywords: ['users', 'customers', 'manage'],
            roles: ['admin'],
        },
        {
            id: 'vendors',
            label: 'Manage Vendors',
            icon: Package,
            action: () => router.push('/admin/vendors'),
            keywords: ['vendors', 'sellers', 'suppliers'],
            roles: ['admin'],
        },
        {
            id: 'drivers',
            label: 'Manage Drivers',
            icon: Truck,
            action: () => router.push('/admin/drivers'),
            keywords: ['drivers', 'delivery', 'logistics'],
            roles: ['admin'],
        },
        {
            id: 'revenue',
            label: 'Revenue Dashboard',
            icon: DollarSign,
            action: () => router.push('/admin/revenue'),
            keywords: ['revenue', 'earnings', 'money', 'commission'],
            roles: ['admin'],
        },

        // Seller commands
        {
            id: 'seller-dashboard',
            label: 'Seller Dashboard',
            icon: TrendingUp,
            action: () => router.push('/seller/dashboard'),
            keywords: ['seller', 'vendor', 'store'],
            roles: ['seller', 'vendor'],
        },
        {
            id: 'products',
            label: 'Manage Products',
            icon: Package,
            action: () => router.push('/seller/products'),
            keywords: ['products', 'inventory', 'catalog'],
            roles: ['seller', 'vendor'],
        },
        {
            id: 'seller-orders',
            label: 'View Orders',
            icon: ShoppingBag,
            action: () => router.push('/seller/orders'),
            keywords: ['orders', 'sales', 'fulfill'],
            roles: ['seller', 'vendor'],
        },

        // Driver commands
        {
            id: 'driver-dashboard',
            label: 'Driver Dashboard',
            icon: Truck,
            action: () => router.push('/driver/dashboard'),
            keywords: ['driver', 'delivery', 'jobs'],
            roles: ['driver'],
        },
        {
            id: 'deliveries',
            label: 'Active Deliveries',
            icon: Package,
            action: () => router.push('/driver/deliveries'),
            keywords: ['deliveries', 'jobs', 'routes'],
            roles: ['driver'],
        },
    ], [router]);

    // Filter commands based on role and search
    const filteredCommands = useMemo(() => {
        const roleFiltered = allCommands.filter(cmd =>
            !cmd.roles || cmd.roles.includes(userRole)
        );

        if (!search) return roleFiltered;

        const searchLower = search.toLowerCase();
        return roleFiltered.filter(cmd => {
            const labelMatch = cmd.label.toLowerCase().includes(searchLower);
            const descMatch = cmd.description?.toLowerCase().includes(searchLower);
            const keywordMatch = cmd.keywords?.some(kw => kw.includes(searchLower));
            return labelMatch || descMatch || keywordMatch;
        });
    }, [allCommands, userRole, search]);

    // Keyboard navigation
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(i => Math.min(i + 1, filteredCommands.length - 1));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(i => Math.max(i - 1, 0));
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (filteredCommands[selectedIndex]) {
                    filteredCommands[selectedIndex].action();
                    onClose();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose, filteredCommands, selectedIndex]);

    // Reset state when opened
    useEffect(() => {
        if (isOpen) {
            setSearch('');
            setSelectedIndex(0);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Command Palette */}
            <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
                {/* Search Input */}
                <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-200">
                    <Search className="h-5 w-5 text-slate-400 shrink-0" />
                    <input
                        type="text"
                        placeholder="Type a command or search..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="flex-1 bg-transparent text-slate-900 placeholder-slate-400 outline-none text-base"
                        autoFocus
                    />
                    <button
                        onClick={onClose}
                        className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <X className="h-4 w-4 text-slate-400" />
                    </button>
                </div>

                {/* Commands List */}
                <div className="max-h-96 overflow-y-auto custom-scrollbar">
                    {filteredCommands.length === 0 ? (
                        <div className="py-12 text-center text-slate-500">
                            <p>No commands found</p>
                        </div>
                    ) : (
                        <div className="py-2">
                            {filteredCommands.map((command, index) => {
                                const Icon = command.icon;
                                const isSelected = index === selectedIndex;

                                return (
                                    <button
                                        key={command.id}
                                        onClick={() => {
                                            command.action();
                                            onClose();
                                        }}
                                        className={`
                      w-full flex items-center gap-3 px-4 py-3 text-left
                      transition-colors
                      ${isSelected ? 'bg-primary-50' : 'hover:bg-slate-50'}
                    `}
                                    >
                                        {Icon && (
                                            <div className={`
                        p-2 rounded-lg shrink-0
                        ${isSelected ? 'bg-primary-100 text-primary-600' : 'bg-slate-100 text-slate-600'}
                      `}>
                                                <Icon className="h-4 w-4" />
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <div className={`font-medium ${isSelected ? 'text-primary-900' : 'text-slate-900'}`}>
                                                {command.label}
                                            </div>
                                            {command.description && (
                                                <div className="text-sm text-slate-500 truncate">
                                                    {command.description}
                                                </div>
                                            )}
                                        </div>
                                        {isSelected && (
                                            <kbd className="px-2 py-1 text-xs font-semibold text-slate-600 bg-slate-100 rounded">
                                                ↵
                                            </kbd>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                            <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded">↑</kbd>
                            <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded">↓</kbd>
                            <span>to navigate</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded">↵</kbd>
                            <span>to select</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
                        <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded">esc</kbd>
                        <span>to close</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

/**
 * Hook to control command palette
 */
export function useCommandPalette() {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setIsOpen(true);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    return {
        isOpen,
        open: () => setIsOpen(true),
        close: () => setIsOpen(false),
    };
}
