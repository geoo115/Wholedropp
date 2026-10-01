"use client";

import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
    label: string;
    href?: string;
}

interface BreadcrumbsProps {
    items: BreadcrumbItem[];
    className?: string;
}

/**
 * Breadcrumb Navigation Component
 * 
 * Amazon/Alibaba style breadcrumbs for navigation hierarchy.
 * - Home icon for first item
 * - Chevron separators
 * - Last item is not clickable (current page)
 * - Truncates long labels on mobile
 */
export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
    if (!items || items.length === 0) return null;

    // Always prepend Home
    const allItems: BreadcrumbItem[] = [
        { label: "Home", href: "/" },
        ...items,
    ];

    return (
        <nav
            aria-label="Breadcrumb"
            className={cn(
                "flex items-center gap-1.5 text-sm text-slate-500 overflow-x-auto scrollbar-hide py-2",
                className
            )}
        >
            {allItems.map((item, index) => {
                const isFirst = index === 0;
                const isLast = index === allItems.length - 1;

                return (
                    <div key={index} className="flex items-center gap-1.5 shrink-0">
                        {/* Separator */}
                        {!isFirst && (
                            <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                        )}

                        {/* Breadcrumb Item */}
                        {isLast ? (
                            // Current page - not clickable
                            <span
                                className="font-medium text-slate-900 truncate max-w-[200px]"
                                aria-current="page"
                            >
                                {isFirst && <Home className="h-4 w-4 inline-block mr-1" />}
                                {item.label}
                            </span>
                        ) : item.href ? (
                            // Clickable link
                            <Link
                                href={item.href}
                                className="hover:text-primary-600 transition-colors truncate max-w-[150px] flex items-center"
                            >
                                {isFirst && <Home className="h-4 w-4 mr-1" />}
                                {!isFirst && item.label}
                            </Link>
                        ) : (
                            // Non-clickable breadcrumb
                            <span className="truncate max-w-[150px]">{item.label}</span>
                        )}
                    </div>
                );
            })}
        </nav>
    );
}

/**
 * Structured Data for SEO
 * Use this to add JSON-LD structured data for breadcrumbs
 */
export function BreadcrumbJsonLd({ items }: { items: BreadcrumbItem[] }) {
    const allItems = [{ label: "Home", href: "/" }, ...items];

    const structuredData = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": allItems.map((item, index) => ({
            "@type": "ListItem",
            "position": index + 1,
            "name": item.label,
            "item": item.href ? `${process.env.NEXT_PUBLIC_BASE_URL || ''}${item.href}` : undefined,
        })),
    };

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
    );
}
