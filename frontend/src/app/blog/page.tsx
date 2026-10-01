"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import Image from "next/image";
import Link from "next/link";
import { Calendar, User, ArrowRight } from "lucide-react";

const blogPosts = [
    {
        id: 1,
        title: "The Future of B2B Procurement: Trends to Watch in 2026",
        excerpt: "How AI, automation, and integrated finance are reshaping the wholesale landscape for retailers.",
        author: "James Wilson",
        date: "Jan 5, 2026",
        category: "Industry Insights",
        image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=600"
    },
    {
        id: 2,
        title: "Understanding Net-60 Terms: A Guide for Small Businesses",
        excerpt: "Why trade credit is the secret weapon for managing cash flow and scaling your inventory.",
        author: "Sarah Chen",
        date: "Jan 2, 2026",
        category: "Finance",
        image: "https://images.unsplash.com/photo-1554224155-98406858d0cb?auto=format&fit=crop&q=80&w=600"
    },
    {
        id: 3,
        title: "Sourcing Strategy: How to Negotiate Better Rates",
        excerpt: "Expert tips on building supplier relationships and leveraging volume to get the best prices.",
        author: "Michael Ross",
        date: "Dec 28, 2025",
        category: "Tips & Tricks",
        image: "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&q=80&w=600"
    },
    {
        id: 4,
        title: "Wholedropp Launches New Logistics Dashboard",
        excerpt: "Track all your shipments in real-time with our updated logistics features.",
        author: "Product Team",
        date: "Dec 15, 2025",
        category: "Product Update",
        image: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=600"
    }
];

export default function BlogPage() {
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <Navbar />

            <main className="flex-1 py-16 md:py-24">
                <div className="container-width">
                    <div className="text-center max-w-2xl mx-auto mb-16">
                        <span className="text-primary-600 font-bold uppercase tracking-wider text-sm mb-3 block">Thinking & Updates</span>
                        <h1 className="text-4xl md:text-5xl font-bold font-display text-slate-900 mb-6">Wholedropp Blog</h1>
                        <p className="text-xl text-slate-600">
                            Insights on wholesale trade, supply chain management, and growing your business.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {blogPosts.map((post) => (
                            <article key={post.id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all border border-slate-100 group flex flex-col">
                                <div className="relative h-48 w-full bg-slate-200 overflow-hidden">
                                    <Image
                                        src={post.image}
                                        alt={post.title}
                                        fill
                                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                    <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-slate-900 border border-slate-200">
                                        {post.category}
                                    </div>
                                </div>

                                <div className="p-6 flex-1 flex flex-col">
                                    <h2 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-primary-600 transition-colors">
                                        <Link href={`/blog/${post.id}`} className="hover:underline">
                                            {post.title}
                                        </Link>
                                    </h2>
                                    <p className="text-slate-500 mb-6 flex-1 line-clamp-3">
                                        {post.excerpt}
                                    </p>

                                    <div className="flex items-center justify-between text-sm text-slate-400 border-t border-slate-100 pt-4 mt-auto">
                                        <div className="flex items-center gap-4">
                                            <div className="flex items-center gap-1">
                                                <User className="h-4 w-4" />
                                                <span>{post.author}</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Calendar className="h-4 w-4" />
                                                <span>{post.date}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>

                    {/* Newsletter */}
                    <div className="mt-20 bg-primary-900 rounded-3xl p-8 md:p-12 text-center text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                        <div className="relative z-10 max-w-xl mx-auto">
                            <h2 className="text-3xl font-bold mb-4">Subscribe to our newsletter</h2>
                            <p className="text-primary-200 mb-8">Get the latest insights detailed strategies delivered straight to your inbox.</p>
                            <div className="flex gap-2">
                                <input type="email" placeholder="Enter your email" className="flex-1 h-12 rounded-xl px-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-white" />
                                <button className="h-12 px-6 bg-white text-primary-900 font-bold rounded-xl hover:bg-primary-50 transition-colors">Subscribe</button>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
