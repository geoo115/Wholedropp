"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export default function ApiDocsPage() {
    return (
        <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1 container-width py-12">
                <h1 className="text-3xl font-bold mb-6">API Documentation</h1>
                <p>Developer documentation and API references.</p>
            </main>
            <Footer />
        </div>
    );
}
