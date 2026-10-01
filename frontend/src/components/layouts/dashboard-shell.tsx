/**
 * Dashboard Shell Component
 * 
 * Main layout wrapper for all dashboards with:
 * - Responsive sidebar (collapsible on mobile/tablet)
 * - Fixed header with navigation
 * - Main content area with max-width container
 * - Breadcrumbs support
 * - Shared across Admin, Buyer, Seller, Driver
 */

"use client";

import { useState } from 'react';
import { PremiumHeader } from './premium-header';
import { PremiumSidebar } from './premium-sidebar';
import { CommandPalette, useCommandPalette } from '../command-palette';

interface DashboardShellProps {
    children: React.ReactNode;
    userRole?: string;
    maxWidth?: 'full' | '7xl' | '6xl' | '5xl';
    showSidebar?: boolean;
    showHeader?: boolean;
    className?: string;
}

export function DashboardShell({
    children,
    userRole = 'buyer',
    maxWidth = '7xl',
    showSidebar = true,
    showHeader = true,
    className = '',
}: DashboardShellProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const commandPalette = useCommandPalette();

    const maxWidthClasses = {
        full: 'max-w-full',
        '7xl': 'max-w-7xl',
        '6xl': 'max-w-6xl',
        '5xl': 'max-w-5xl',
    };

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Command Palette */}
            <CommandPalette
                isOpen={commandPalette.isOpen}
                onClose={commandPalette.close}
                userRole={userRole}
            />

            {/* Sidebar */}
            {showSidebar && (
                <PremiumSidebar
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    userRole={userRole}
                />
            )}

            {/* Main Content Area */}
            <div
                className={`
          ${showSidebar ? 'lg:ml-[var(--dashboard-sidebar-width,256px)]' : ''}
          min-h-screen
          transition-all duration-300
        `}
            >
                {/* Header */}
                {showHeader && (
                    <PremiumHeader
                        onMenuClick={() => setSidebarOpen(true)}
                        onSearchClick={commandPalette.open}
                        showSearch
                        showNotifications
                    />
                )}

                {/* Page Content */}
                <main className={`p-4 lg:p-6 ${className}`}>
                    <div className={`mx-auto ${maxWidthClasses[maxWidth]}`}>
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
