"use client";

import { notFound, useParams } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, MapPin, Phone, Mail, Star, Package, ArrowLeft } from "lucide-react";
import Link from "next/link";

// Mock data - in a real app this would fetch based on slug
const getVendor = (slug: string) => {
    // This is just a placeholder. In reality, you'd fetch from API
    return {
        name: slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        slug,
        description: "Premium wholesale supplier for cafes, restaurants, and retail businesses. Best prices guaranteed.",
        rating: 4.8,
        reviews: 124,
        location: "London, UK",
        phone: "+44 20 1234 5678",
        email: "contact@" + slug + ".com",
        category: "Food & Beverage",
        joinedDate: "2023"
    };
};

export default function VendorDetailsPage() {
    const params = useParams();
    const slug = params?.slug as string;
    const vendor = getVendor(slug);

    if (!slug) return notFound();

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
            <Navbar />

            <main className="flex-1 container-width py-12">
                <Link href="/vendors">
                    <Button variant="ghost" className="mb-6 pl-0 hover:pl-2 transition-all">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Vendors
                    </Button>
                </Link>

                {/* Header */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 shadow-sm border border-slate-200 dark:border-slate-800 mb-8">
                    <div className="flex flex-col md:flex-row gap-8 items-start">
                        <div className="w-24 h-24 rounded-xl bg-gradient-to-br from-primary-100 to-indigo-100 dark:from-primary-900/50 dark:to-indigo-900/50 flex items-center justify-center text-primary-600 dark:text-primary-400">
                            <Building2 className="h-10 w-10" />
                        </div>

                        <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-3 mb-2">
                                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{vendor.name}</h1>
                                <Badge variant="success" className="rounded-full">Verified Supplier</Badge>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 dark:text-slate-400 mb-6">
                                <div className="flex items-center gap-1">
                                    <Star className="h-4 w-4 text-yellow-500 fill-current" />
                                    <span className="font-medium text-slate-900 dark:text-white">{vendor.rating}</span>
                                    <span>({vendor.reviews} reviews)</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <MapPin className="h-4 w-4" />
                                    {vendor.location}
                                </div>
                                <div className="flex items-center gap-1">
                                    <Package className="h-4 w-4" />
                                    Member since {vendor.joinedDate}
                                </div>
                            </div>

                            <p className="text-slate-600 dark:text-slate-300 max-w-2xl mb-6">{vendor.description}</p>

                            <div className="flex flex-wrap gap-3">
                                <Button>Contact Supplier</Button>
                                <Button variant="outline">View Catalog</Button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Contact Info */}
                <div className="grid md:grid-cols-3 gap-6">
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                            <Phone className="h-5 w-5 text-primary-600" />
                            Contact
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 mb-1">Phone Support:</p>
                        <p className="font-medium text-slate-900 dark:text-white">{vendor.phone}</p>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                            <Mail className="h-5 w-5 text-primary-600" />
                            Email
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 mb-1">General Inquiries:</p>
                        <p className="font-medium text-slate-900 dark:text-white">{vendor.email}</p>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                            <Building2 className="h-5 w-5 text-primary-600" />
                            Business Info
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 mb-1">Category:</p>
                        <p className="font-medium text-slate-900 dark:text-white">{vendor.category}</p>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
