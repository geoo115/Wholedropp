"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BulkOrderUpload } from "@/components/orders/bulk-upload";
import { Card, CardContent } from "@/components/ui/card";
import { FileSpreadsheet, Zap, CheckCircle, Clock } from "lucide-react";
import Link from "next/link";

export default function BulkUploadPage() {
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <Navbar />

            <main className="flex-1 container-width py-8">
                <div className="max-w-2xl mx-auto">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center mx-auto mb-4">
                            <FileSpreadsheet className="h-8 w-8 text-primary-600" />
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900 mb-2">Bulk Order Upload</h1>
                        <p className="text-slate-500">
                            Upload a CSV file with SKUs or barcodes to quickly add multiple products to your cart
                        </p>
                    </div>

                    {/* Upload Component */}
                    <BulkOrderUpload className="mb-8" />

                    {/* Features */}
                    <div className="grid grid-cols-3 gap-4 text-center mb-8">
                        <div>
                            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-2">
                                <Zap className="h-5 w-5 text-emerald-600" />
                            </div>
                            <p className="text-xs font-medium text-slate-700">Fast Processing</p>
                            <p className="text-xs text-slate-500">Upload hundreds of items</p>
                        </div>
                        <div>
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-2">
                                <CheckCircle className="h-5 w-5 text-blue-600" />
                            </div>
                            <p className="text-xs font-medium text-slate-700">Auto-Match</p>
                            <p className="text-xs text-slate-500">SKU & barcode lookup</p>
                        </div>
                        <div>
                            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-2">
                                <Clock className="h-5 w-5 text-amber-600" />
                            </div>
                            <p className="text-xs font-medium text-slate-700">Save Time</p>
                            <p className="text-xs text-slate-500">No manual searching</p>
                        </div>
                    </div>

                    {/* Instructions */}
                    <Card className="bg-slate-100 border-0">
                        <CardContent className="p-6">
                            <h3 className="font-semibold text-slate-900 mb-3">CSV Format Guide</h3>
                            <div className="space-y-3 text-sm text-slate-600">
                                <p>Your CSV file should have the following columns:</p>
                                <div className="bg-white p-3 rounded-lg font-mono text-xs">
                                    SKU/Barcode, Product Name (optional), Quantity
                                </div>
                                <p className="text-xs">
                                    <strong>Example:</strong><br />
                                    5000112637922, Coca Cola 330ml, 24<br />
                                    SKU-001, , 12 (name optional)<br />
                                    5000295142367, Walkers Crisps, 6
                                </p>
                                <p className="text-xs text-slate-500">
                                    The first row should be headers and will be skipped during processing.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </main>

            <Footer />
        </div>
    );
}
