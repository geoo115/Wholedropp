"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Scan, X } from "lucide-react";
import { BarcodeScanner } from "@/components/barcode-scanner";
import { Button } from "@/components/ui/button";

export function ProductActions() {
    const [showScanner, setShowScanner] = useState(false);
    const router = useRouter();

    const handleScan = (barcode: string) => {
        setShowScanner(false);
        // Redirect to the barcode lookup endpoint or search
        // Logic: fetch product by barcode. For MVP, we'll assume the API redirects or we search.
        // The backend endpoint is /api/v1/products/barcode/{ean}.
        // We can fetch that and redirect to product detail /products/{id}.
        // For now, let's navigate to a special route or just fetch client side.

        // Easier client-side flow:
        fetch(`/api/v1/products/barcode/${barcode}`)
            .then(res => {
                if (res.ok) return res.json();
                throw new Error("Product not found");
            })
            .then(product => {
                router.push(`/products/${product.id}`);
            })
            .catch(() => {
                alert("Product not found for barcode: " + barcode);
            });
    };

    return (
        <>
            <Button
                onClick={() => setShowScanner(true)}
                className="gap-2 bg-slate-900 border-slate-900 shadow-lg hover:bg-slate-800"
            >
                <Scan className="h-4 w-4" />
                <span className="hidden sm:inline">Scan to Order</span>
            </Button>

            {showScanner && (
                <BarcodeScanner
                    isOpen={true}
                    onScan={handleScan}
                    onClose={() => setShowScanner(false)}
                />
            )}
        </>
    );
}
