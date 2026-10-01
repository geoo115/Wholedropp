"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
    Camera,
    X,
    Loader2,
    Package,
    ShoppingCart,
    AlertCircle,
    Scan,
    FlashlightOff,
    Flashlight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api, Product } from "@/lib/api";
import { useCart } from "@/context/cart-context";
import { formatGBP } from "@/lib/utils";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface BarcodeScannerProps {
    onProductFound?: (product: Product) => void;
    onClose?: () => void;
    className?: string;
}

export function BarcodeScanner({ onProductFound, onClose, className }: BarcodeScannerProps) {
    const [scanning, setScanning] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [product, setProduct] = useState<Product | null>(null);
    const [manualBarcode, setManualBarcode] = useState("");
    const [torch, setTorch] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const { addToCart } = useCart();

    // Start camera
    const startCamera = async () => {
        setError(null);
        setProduct(null);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: "environment",
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }
            });

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                streamRef.current = stream;
                setScanning(true);
            }
        } catch (err) {
            console.error("Camera error:", err);
            setError("Unable to access camera. Please allow camera permissions or enter barcode manually.");
        }
    };

    // Stop camera
    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        setScanning(false);
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => stopCamera();
    }, []);

    // Toggle torch (if supported)
    const toggleTorch = async () => {
        if (streamRef.current) {
            const track = streamRef.current.getVideoTracks()[0];
            const capabilities = track.getCapabilities() as any;

            if (capabilities.torch) {
                await track.applyConstraints({
                    advanced: [{ torch: !torch } as any]
                });
                setTorch(!torch);
            } else {
                toast.error("Flashlight not supported on this device");
            }
        }
    };

    // Lookup barcode
    const lookupBarcode = async (barcode: string) => {
        if (barcode.length !== 13) {
            setError("Invalid barcode. Must be 13 digits (EAN-13).");
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const res = await api.getProductByBarcode(barcode);

            if (res.success && res.data) {
                setProduct(res.data);
                onProductFound?.(res.data);
                stopCamera();
                toast.success(`Found: ${res.data.name}`);
            } else {
                setError("Product not found for this barcode");
            }
        } catch (err) {
            setError("Failed to lookup barcode. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    // Handle manual entry
    const handleManualSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (manualBarcode.trim()) {
            lookupBarcode(manualBarcode.trim());
        }
    };

    // Add to cart
    const handleAddToCart = () => {
        if (product) {
            addToCart(product, 1);
            toast.success("Added to cart!");
        }
    };

    return (
        <div className={cn("relative", className)}>
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Scan className="h-5 w-5 text-primary-600" />
                    <h3 className="font-bold text-slate-900">Scan Barcode</h3>
                </div>
                {onClose && (
                    <Button variant="ghost" size="sm" onClick={onClose}>
                        <X className="h-4 w-4" />
                    </Button>
                )}
            </div>

            {/* Scanner view */}
            {!product && (
                <>
                    {scanning ? (
                        <div className="relative aspect-video bg-black rounded-xl overflow-hidden mb-4">
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                className="w-full h-full object-cover"
                            />

                            {/* Scan overlay */}
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-64 h-40 border-2 border-white/50 rounded-lg relative">
                                    <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-primary-500" />
                                    <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-primary-500" />
                                    <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-primary-500" />
                                    <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-primary-500" />

                                    {/* Scanning line animation */}
                                    <div className="absolute inset-x-0 top-0 h-0.5 bg-primary-500 animate-scan" />
                                </div>
                            </div>

                            {/* Controls */}
                            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={toggleTorch}
                                    className="bg-white/20 hover:bg-white/30"
                                >
                                    {torch ? <FlashlightOff className="h-4 w-4" /> : <Flashlight className="h-4 w-4" />}
                                </Button>
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={stopCamera}
                                    className="bg-white/20 hover:bg-white/30"
                                >
                                    Cancel
                                </Button>
                            </div>

                            {loading && (
                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                    <Loader2 className="h-8 w-8 text-white animate-spin" />
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center gap-4 py-8">
                            <div className="w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center">
                                <Camera className="h-10 w-10 text-primary-600" />
                            </div>
                            <Button onClick={startCamera} size="lg">
                                <Camera className="h-5 w-5 mr-2" />
                                Start Scanning
                            </Button>
                        </div>
                    )}

                    {/* Manual entry */}
                    <div className="relative">
                        <div className="absolute inset-x-0 top-0 flex items-center">
                            <div className="flex-1 border-t border-slate-200" />
                            <span className="px-3 text-xs text-slate-400 bg-white">or enter manually</span>
                            <div className="flex-1 border-t border-slate-200" />
                        </div>
                    </div>

                    <form onSubmit={handleManualSubmit} className="mt-6">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={manualBarcode}
                                onChange={(e) => setManualBarcode(e.target.value.replace(/\D/g, ""))}
                                placeholder="Enter 13-digit barcode"
                                maxLength={13}
                                className="flex-1 px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            />
                            <Button type="submit" disabled={loading || manualBarcode.length !== 13}>
                                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Look up"}
                            </Button>
                        </div>
                    </form>

                    {/* Error */}
                    {error && (
                        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                            <p className="text-sm text-red-700">{error}</p>
                        </div>
                    )}
                </>
            )}

            {/* Product result */}
            {product && (
                <Card className="overflow-hidden">
                    <CardContent className="p-0">
                        <div className="flex gap-4 p-4">
                            <div className="w-20 h-20 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                                {product.image_url ? (
                                    <img src={product.image_url} alt={product.name} className="w-full h-full object-cover rounded-lg" />
                                ) : (
                                    <Package className="h-8 w-8 text-slate-400" />
                                )}
                            </div>

                            <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-slate-900 line-clamp-2">{product.name}</h4>
                                <p className="text-sm text-slate-500">{product.vendor_name}</p>
                                <div className="flex items-center gap-2 mt-2">
                                    <span className="text-lg font-bold text-primary-600">{formatGBP(product.our_price)}</span>
                                    {product.benchmark_price > product.our_price && (
                                        <Badge className="bg-emerald-100 text-emerald-700">
                                            Save {Math.round((1 - product.our_price / product.benchmark_price) * 100)}%
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex border-t border-slate-100">
                            <Button
                                variant="ghost"
                                className="flex-1 rounded-none h-12"
                                onClick={() => {
                                    setProduct(null);
                                    setManualBarcode("");
                                }}
                            >
                                Scan Another
                            </Button>
                            <Link href={`/products/${product.id}`} className="flex-1">
                                <Button variant="ghost" className="w-full rounded-none h-12">
                                    View Details
                                </Button>
                            </Link>
                            <Button
                                className="flex-1 rounded-none h-12"
                                onClick={handleAddToCart}
                            >
                                <ShoppingCart className="h-4 w-4 mr-2" />
                                Add to Cart
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* CSS for scan animation */}
            <style jsx>{`
        @keyframes scan {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(160px); }
        }
        .animate-scan {
          animation: scan 2s ease-in-out infinite;
        }
      `}</style>
        </div>
    );
}

// Floating scan button for mobile
export function ScanButton({ className }: { className?: string }) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button
                onClick={() => setOpen(true)}
                className={cn(
                    "fixed bottom-20 right-4 z-40 h-14 w-14 rounded-full shadow-lg",
                    className
                )}
            >
                <Scan className="h-6 w-6" />
            </Button>

            {open && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
                    <Card className="w-full max-w-md max-h-[90vh] overflow-auto">
                        <CardContent className="p-4">
                            <BarcodeScanner onClose={() => setOpen(false)} />
                        </CardContent>
                    </Card>
                </div>
            )}
        </>
    );
}
