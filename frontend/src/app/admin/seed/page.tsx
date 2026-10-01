"use client";

import { useState } from "react";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { MOCK_PRODUCTS } from "@/lib/mock-data";
import { Loader2, CheckCircle2, AlertTriangle, UploadCloud } from "lucide-react";

interface CreateProductPayload {
    name: string;
    description: string;
    unit_price: number;
    category: string;
    image_url: string;
    stock_qty: number;
    sku: string;
    min_order_qty: number;
    unit_type: string;
}

export default function SeedPage() {
    const { user } = useAuth();
    const [seeding, setSeeding] = useState(false);
    const [progress, setProgress] = useState<string[]>([]);
    const [error, setError] = useState("");

    const handleSeedProducts = async () => {
        if (!user) {
            setError("You must be logged in to seed data.");
            return;
        }

        setSeeding(true);
        setProgress([]);
        setError("");

        try {
            // Token is handled by api client
            let successCount = 0;

            for (const product of MOCK_PRODUCTS) {
                setProgress(prev => [...prev, `Creating ${product.name}...`]);

                // Map mock product to payload
                const payload: CreateProductPayload = {
                    name: product.name,
                    description: product.description,
                    unit_price: product.unit_price,
                    category: product.category,
                    image_url: product.image_url,
                    stock_qty: product.stock_qty,
                    sku: product.sku,
                    min_order_qty: product.min_order_qty,
                    unit_type: product.unit_type
                };

                try {
                    // We use 'createProduct' which is under 'admin' namespace in api.ts
                    await api.admin.createProduct(payload);
                    successCount++;
                } catch (err) {
                    console.error(`Failed to create ${product.name}`, err);
                    setProgress(prev => [...prev, `❌ Failed: ${product.name}`]);
                }
            }

            setProgress(prev => [...prev, `✅ Seeding complete. Created ${successCount} products.`]);

        } catch (err: any) {
            setError(err.message || "Seeding failed");
        } finally {
            setSeeding(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 py-12 px-4">
            <div className="max-w-2xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Database Seeder</h1>
                    <p className="text-slate-600 mt-2">Hydrate the backend with test data from the frontend mock library.</p>
                </div>

                <div className="card p-6">
                    <h2 className="text-lg font-semibold mb-4">Seed Products</h2>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                        <div className="flex gap-3">
                            <AlertTriangle className="h-5 w-5 text-yellow-600 flex-shrink-0" />
                            <p className="text-sm text-yellow-700">
                                This action will create <strong>{MOCK_PRODUCTS.length}</strong> new products in the database linked to your current user account.
                                Duplicate products may be created if run multiple times.
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={handleSeedProducts}
                        disabled={seeding}
                        className="btn-primary w-full flex items-center justify-center gap-2 py-3"
                    >
                        {seeding ? (
                            <>
                                <Loader2 className="h-5 w-5 animate-spin" />
                                Seeding Database...
                            </>
                        ) : (
                            <>
                                <UploadCloud className="h-5 w-5" />
                                Start Seeding
                            </>
                        )}
                    </button>
                </div>

                {error && (
                    <div className="p-4 bg-red-50 text-red-700 rounded-lg border border-red-200">
                        {error}
                    </div>
                )}

                {progress.length > 0 && (
                    <div className="card p-6 bg-slate-900 text-slate-300 font-mono text-sm max-h-96 overflow-y-auto">
                        {progress.map((line, i) => (
                            <div key={i} className="py-1 border-b border-slate-800 last:border-0">
                                {line}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
