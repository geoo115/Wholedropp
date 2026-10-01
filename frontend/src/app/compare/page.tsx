"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CompareTable } from "@/components/products/compare";
import { Scale } from "lucide-react";

export default function ComparePage() {
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <Navbar />

            <main className="flex-1 container-width py-8">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center mx-auto mb-4">
                        <Scale className="h-8 w-8 text-primary-600" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 mb-2">Product Comparison</h1>
                    <p className="text-slate-500">
                        Compare products side by side to find the best deal
                    </p>
                </div>

                {/* Comparison Table */}
                <CompareTable />
            </main>

            <Footer />
        </div>
    );
}
