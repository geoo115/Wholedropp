"use client";

import { useState, useRef, useCallback } from "react";
import {
    Upload,
    FileSpreadsheet,
    Check,
    X,
    AlertCircle,
    Download,
    ShoppingCart,
    Loader2,
    FileWarning,
    Package
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useCart } from "@/context/cart-context";
import { formatGBP } from "@/lib/utils";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ParsedRow {
    sku?: string;
    barcode?: string;
    productName?: string;
    quantity: number;
    status: "pending" | "found" | "not_found" | "error";
    product?: any;
    error?: string;
}

interface BulkUploadProps {
    onComplete?: (addedCount: number) => void;
    className?: string;
}

export function BulkOrderUpload({ onComplete, className }: BulkUploadProps) {
    const [file, setFile] = useState<File | null>(null);
    const [rows, setRows] = useState<ParsedRow[]>([]);
    const [processing, setProcessing] = useState(false);
    const [step, setStep] = useState<"upload" | "review" | "complete">("upload");
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { addToCart } = useCart();

    // Handle file drop
    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile && (droppedFile.type === "text/csv" || droppedFile.name.endsWith(".csv"))) {
            handleFile(droppedFile);
        } else {
            toast.error("Please upload a CSV file");
        }
    }, []);

    // Handle file selection
    const handleFile = async (selectedFile: File) => {
        setFile(selectedFile);
        setProcessing(true);

        try {
            const text = await selectedFile.text();
            const lines = text.split("\n").filter(line => line.trim());

            // Skip header row
            const dataLines = lines.slice(1);

            const parsed: ParsedRow[] = dataLines.map(line => {
                const cols = line.split(",").map(c => c.trim().replace(/^"|"$/g, ""));

                // Expected format: SKU/Barcode, Product Name (optional), Quantity
                return {
                    sku: cols[0] || undefined,
                    barcode: cols[0]?.length === 13 ? cols[0] : undefined,
                    productName: cols[1] || undefined,
                    quantity: parseInt(cols[2]) || parseInt(cols[1]) || 1,
                    status: "pending" as const,
                };
            }).filter(row => row.sku || row.barcode);

            setRows(parsed);

            // Look up products
            await lookupProducts(parsed);

            setStep("review");
        } catch (err) {
            console.error("Parse error:", err);
            toast.error("Failed to parse CSV file");
        } finally {
            setProcessing(false);
        }
    };

    // Look up products by SKU/barcode
    const lookupProducts = async (parsedRows: ParsedRow[]) => {
        const updatedRows = [...parsedRows];

        for (let i = 0; i < updatedRows.length; i++) {
            const row = updatedRows[i];

            try {
                let product = null;

                // Try barcode lookup first
                if (row.barcode) {
                    const res = await api.getProductByBarcode(row.barcode);
                    if (res.success && res.data) {
                        product = res.data;
                    }
                }

                // Try SKU search if barcode failed
                if (!product && row.sku) {
                    const res = await api.getProducts({ search: row.sku, page_size: 1 });
                    if (res.success && res.data && (res.data as any[]).length > 0) {
                        product = (res.data as any[])[0];
                    }
                }

                if (product) {
                    updatedRows[i] = {
                        ...row,
                        status: "found",
                        product,
                        productName: product.name,
                    };
                } else {
                    updatedRows[i] = {
                        ...row,
                        status: "not_found",
                        error: "Product not found",
                    };
                }
            } catch (err) {
                updatedRows[i] = {
                    ...row,
                    status: "error",
                    error: "Lookup failed",
                };
            }

            // Update state progressively
            if (i % 5 === 0) {
                setRows([...updatedRows]);
            }
        }

        setRows(updatedRows);
    };

    // Add all found products to cart
    const handleAddToCart = () => {
        const foundRows = rows.filter(r => r.status === "found" && r.product);

        foundRows.forEach(row => {
            addToCart(row.product, row.quantity);
        });

        toast.success(`Added ${foundRows.length} items to cart`);
        setStep("complete");
        onComplete?.(foundRows.length);
    };

    // Update quantity for a row
    const updateQuantity = (index: number, quantity: number) => {
        setRows(prev => prev.map((row, i) =>
            i === index ? { ...row, quantity: Math.max(1, quantity) } : row
        ));
    };

    // Remove a row
    const removeRow = (index: number) => {
        setRows(prev => prev.filter((_, i) => i !== index));
    };

    // Download template
    const downloadTemplate = () => {
        const template = "SKU/Barcode,Product Name,Quantity\n5000112637922,Coca Cola 330ml,24\n5000295142367,Walkers Crisps,12\n";
        const blob = new Blob([template], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "bulk_order_template.csv";
        a.click();
        URL.revokeObjectURL(url);
    };

    // Reset
    const reset = () => {
        setFile(null);
        setRows([]);
        setStep("upload");
    };

    const foundCount = rows.filter(r => r.status === "found").length;
    const notFoundCount = rows.filter(r => r.status === "not_found" || r.status === "error").length;
    const totalValue = rows
        .filter(r => r.status === "found" && r.product)
        .reduce((sum, r) => sum + (r.product.our_price || 0) * r.quantity, 0);

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <FileSpreadsheet className="h-5 w-5" />
                    Bulk Order Upload
                </CardTitle>
            </CardHeader>
            <CardContent>
                {step === "upload" && (
                    <>
                        {/* Drop Zone */}
                        <div
                            onDrop={handleDrop}
                            onDragOver={(e) => e.preventDefault()}
                            onClick={() => fileInputRef.current?.click()}
                            className={cn(
                                "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors",
                                "hover:border-primary-400 hover:bg-primary-50/50",
                                processing ? "border-primary-400 bg-primary-50" : "border-slate-200"
                            )}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".csv"
                                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                                className="hidden"
                            />

                            {processing ? (
                                <>
                                    <Loader2 className="h-12 w-12 mx-auto text-primary-500 animate-spin mb-4" />
                                    <p className="font-medium text-slate-700">Processing file...</p>
                                </>
                            ) : (
                                <>
                                    <Upload className="h-12 w-12 mx-auto text-slate-300 mb-4" />
                                    <p className="font-medium text-slate-700 mb-1">
                                        Drop your CSV file here or click to browse
                                    </p>
                                    <p className="text-sm text-slate-500">
                                        Supports SKU, Barcode, and product names
                                    </p>
                                </>
                            )}
                        </div>

                        {/* Template Download */}
                        <div className="mt-4 flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                            <div>
                                <p className="text-sm font-medium text-slate-700">Need a template?</p>
                                <p className="text-xs text-slate-500">Download our CSV template to get started</p>
                            </div>
                            <Button variant="outline" size="sm" onClick={downloadTemplate}>
                                <Download className="h-4 w-4 mr-2" />
                                Template
                            </Button>
                        </div>
                    </>
                )}

                {step === "review" && (
                    <>
                        {/* Summary */}
                        <div className="flex items-center gap-4 mb-6">
                            <div className="flex-1 p-4 bg-emerald-50 rounded-xl text-center">
                                <p className="text-2xl font-bold text-emerald-600">{foundCount}</p>
                                <p className="text-xs text-emerald-700">Products Found</p>
                            </div>
                            <div className="flex-1 p-4 bg-red-50 rounded-xl text-center">
                                <p className="text-2xl font-bold text-red-600">{notFoundCount}</p>
                                <p className="text-xs text-red-700">Not Found</p>
                            </div>
                            <div className="flex-1 p-4 bg-primary-50 rounded-xl text-center">
                                <p className="text-2xl font-bold text-primary-600">{formatGBP(totalValue)}</p>
                                <p className="text-xs text-primary-700">Est. Total</p>
                            </div>
                        </div>

                        {/* Items List */}
                        <div className="max-h-80 overflow-y-auto mb-4 space-y-2">
                            {rows.map((row, index) => (
                                <div
                                    key={index}
                                    className={cn(
                                        "flex items-center gap-3 p-3 rounded-lg",
                                        row.status === "found" ? "bg-emerald-50" : "bg-red-50"
                                    )}
                                >
                                    <div className={cn(
                                        "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                                        row.status === "found" ? "bg-emerald-100" : "bg-red-100"
                                    )}>
                                        {row.status === "found" ? (
                                            <Check className="h-4 w-4 text-emerald-600" />
                                        ) : (
                                            <FileWarning className="h-4 w-4 text-red-600" />
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm text-slate-900 truncate">
                                            {row.productName || row.sku || row.barcode}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {row.sku || row.barcode}
                                            {row.status !== "found" && row.error && (
                                                <span className="text-red-500 ml-2">{row.error}</span>
                                            )}
                                        </p>
                                    </div>

                                    {row.status === "found" && (
                                        <>
                                            <input
                                                type="number"
                                                value={row.quantity}
                                                onChange={(e) => updateQuantity(index, parseInt(e.target.value))}
                                                min="1"
                                                className="w-16 px-2 py-1 text-center border rounded text-sm"
                                            />
                                            <span className="text-sm font-medium text-slate-700 w-20 text-right">
                                                {formatGBP((row.product?.our_price || 0) * row.quantity)}
                                            </span>
                                        </>
                                    )}

                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => removeRow(index)}
                                        className="h-8 w-8 p-0 text-slate-400 hover:text-red-500"
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3">
                            <Button variant="outline" onClick={reset} className="flex-1">
                                Start Over
                            </Button>
                            <Button
                                onClick={handleAddToCart}
                                disabled={foundCount === 0}
                                className="flex-1"
                            >
                                <ShoppingCart className="h-4 w-4 mr-2" />
                                Add {foundCount} Items to Cart
                            </Button>
                        </div>
                    </>
                )}

                {step === "complete" && (
                    <div className="text-center py-8">
                        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                            <Check className="h-8 w-8 text-emerald-600" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">
                            {foundCount} Items Added!
                        </h3>
                        <p className="text-slate-500 mb-6">
                            Your bulk order has been added to your cart
                        </p>
                        <div className="flex gap-3 justify-center">
                            <Button variant="outline" onClick={reset}>
                                Upload Another
                            </Button>
                            <Button onClick={() => window.location.href = "/cart"}>
                                <ShoppingCart className="h-4 w-4 mr-2" />
                                View Cart
                            </Button>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
