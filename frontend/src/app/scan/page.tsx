"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BarcodeScanner } from "@/components/products/barcode-scanner";
import { Card, CardContent } from "@/components/ui/card";
import { Scan, Smartphone, Zap, ShoppingCart } from "lucide-react";

export default function ScanPage() {
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <Navbar />

            <main className="flex-1 container-width py-8">
                <div className="max-w-lg mx-auto">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center mx-auto mb-4">
                            <Scan className="h-8 w-8 text-primary-600" />
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900 mb-2">Scan to Order</h1>
                        <p className="text-slate-500">
                            Scan any EAN-13 barcode to quickly find and reorder products
                        </p>
                    </div>

                    {/* Scanner */}
                    <Card className="mb-8">
                        <CardContent className="p-6">
                            <BarcodeScanner />
                        </CardContent>
                    </Card>

                    {/* Features */}
                    <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-2">
                                <Smartphone className="h-5 w-5 text-blue-600" />
                            </div>
                            <p className="text-xs font-medium text-slate-700">Mobile Friendly</p>
                        </div>
                        <div>
                            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-2">
                                <Zap className="h-5 w-5 text-amber-600" />
                            </div>
                            <p className="text-xs font-medium text-slate-700">Instant Lookup</p>
                        </div>
                        <div>
                            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-2">
                                <ShoppingCart className="h-5 w-5 text-emerald-600" />
                            </div>
                            <p className="text-xs font-medium text-slate-700">Quick Add</p>
                        </div>
                    </div>

                    {/* Tips */}
                    <Card className="mt-8 bg-slate-100 border-0">
                        <CardContent className="p-4">
                            <h3 className="font-semibold text-slate-900 mb-2">Tips for scanning:</h3>
                            <ul className="text-sm text-slate-600 space-y-1">
                                <li>• Hold the barcode steady in good lighting</li>
                                <li>• Ensure the entire barcode is visible in the frame</li>
                                <li>• Use the flashlight in low-light conditions</li>
                                <li>• Enter barcode manually if scanning fails</li>
                            </ul>
                        </CardContent>
                    </Card>
                </div>
            </main>

            <Footer />
        </div>
    );
}
