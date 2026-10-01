/**
 * Premium Footer Component
 * 
 * Enhanced footer with:
 * - 4-column layout
 * - Newsletter signup
 * - Social media links
 * - Trust badges
 * - Copyright info
 */

"use client";

import Link from "next/link";
import { Facebook, Twitter, Linkedin, Instagram, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { useTheme } from "next-themes";
import { useState } from "react";

interface FooterColumn {
    title: string;
    links: Array<{
        label: string;
        href: string;
    }>;
}

interface PremiumFooterProps {
    columns?: FooterColumn[];
    newsletter?: boolean;
    social?: boolean;
    className?: string;
}

const defaultColumns: FooterColumn[] = [
    {
        title: "Product",
        links: [
            { label: "Features", href: "/features" },
            { label: "Pricing", href: "/pricing" },
            { label: "Integrations", href: "/integrations" },
            { label: "Updates", href: "/updates" },
        ],
    },
    {
        title: "Company",
        links: [
            { label: "About", href: "/about" },
            { label: "Contact", href: "/contact" },
            { label: "Careers", href: "/careers" },
            { label: "Blog", href: "/blog" },
        ],
    },
    {
        title: "Resources",
        links: [
            { label: "Help Center", href: "/help" },
            { label: "API Docs", href: "/docs" },
            { label: "Status", href: "/status" },
            { label: "Changelog", href: "/changelog" },
        ],
    },
    {
        title: "Legal",
        links: [
            { label: "Privacy", href: "/privacy" },
            { label: "Terms", href: "/terms" },
            { label: "Cookies", href: "/cookies" },
            { label: "Licenses", href: "/licenses" },
        ],
    },
];

export function PremiumFooter({
    columns = defaultColumns,
    newsletter = true,
    social = true,
    className = "",
}: PremiumFooterProps) {
    const { theme } = useTheme();
    const [email, setEmail] = useState("");
    const [subscribed, setSubscribed] = useState(false);

    const handleSubscribe = (e: React.FormEvent) => {
        e.preventDefault();
        // TODO: Implement newsletter subscription
        setSubscribed(true);
        setEmail("");
    };

    return (
        <footer className={`bg-slate-900 text-white ${className}`}>
            <div className="container-width py-16">
                {/* Top Section */}
                <div className="grid md:grid-cols-2 lg:grid-cols-6 gap-12 mb-12">
                    {/* Brand + Newsletter */}
                    <div className="lg:col-span-2">
                        <div className="mb-6">
                            <Logo variant="light" size="md" />
                            <p className="text-slate-400 mt-3">
                                Wholesale ordering with built-in accounting
                            </p>
                        </div>

                        {newsletter && (
                            <div>
                                <h4 className="font-semibold mb-3">Stay updated</h4>
                                {subscribed ? (
                                    <div className="flex items-center gap-2 text-emerald-400">
                                        <Mail className="h-5 w-5" />
                                        <span className="text-sm">Thanks for subscribing!</span>
                                    </div>
                                ) : (
                                    <form onSubmit={handleSubscribe} className="flex gap-2">
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="Enter your email"
                                            className="flex-1 px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                                            required
                                        />
                                        <Button type="submit" className="shrink-0">
                                            Subscribe
                                        </Button>
                                    </form>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Link Columns */}
                    {columns.map((column, idx) => (
                        <div key={idx}>
                            <h4 className="font-semibold mb-4">{column.title}</h4>
                            <ul className="space-y-3">
                                {column.links.map((link, linkIdx) => (
                                    <li key={linkIdx}>
                                        <Link
                                            href={link.href}
                                            className="text-slate-400 hover:text-white transition-colors"
                                        >
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Bottom Section */}
                <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    {/* Copyright */}
                    <p className="text-slate-400 text-sm">
                        © {new Date().getFullYear()} Wholedropp. All rights reserved.
                    </p>

                    {/* Social Links */}
                    {social && (
                        <div className="flex items-center gap-4">
                            <Link
                                href="https://twitter.com"
                                target="_blank"
                                className="text-slate-400 hover:text-white transition-colors"
                            >
                                <Twitter className="h-5 w-5" />
                            </Link>
                            <Link
                                href="https://linkedin.com"
                                target="_blank"
                                className="text-slate-400 hover:text-white transition-colors"
                            >
                                <Linkedin className="h-5 w-5" />
                            </Link>
                            <Link
                                href="https://facebook.com"
                                target="_blank"
                                className="text-slate-400 hover:text-white transition-colors"
                            >
                                <Facebook className="h-5 w-5" />
                            </Link>
                            <Link
                                href="https://instagram.com"
                                target="_blank"
                                className="text-slate-400 hover:text-white transition-colors"
                            >
                                <Instagram className="h-5 w-5" />
                            </Link>
                        </div>
                    )}

                    {/* Trust Badges */}
                    <div className="flex items-center gap-4">
                        <div className="text-xs text-slate-500 flex items-center gap-2">
                            <span className="px-2 py-1 bg-slate-800 rounded">🔒 SSL Secure</span>
                            <span className="px-2 py-1 bg-slate-800 rounded">GDPR Compliant</span>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
