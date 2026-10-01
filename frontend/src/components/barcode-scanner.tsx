"use client";

import { useState, useRef, useEffect } from "react";
import { api, Product } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Barcode, Search, ShoppingCart, Camera, Keyboard } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { useRouter } from "next/navigation";
import { useHaptic } from "@/hooks/use-haptic";
import { BrowserMultiFormatReader, NotFoundException } from "@zxing/library";

interface BarcodeScannerProps {
    isOpen: boolean;
    onClose: () => void;
    onScan?: (barcode: string) => void;
}

export function BarcodeScanner({ isOpen, onClose, onScan }: BarcodeScannerProps) {
    const router = useRouter();
    const { addToCart } = useCart();
    const { trigger: triggerHaptic } = useHaptic();
    const [barcode, setBarcode] = useState("");
    const [loading, setLoading] = useState(false);
    const [product, setProduct] = useState<Product | null>(null);
    const [error, setError] = useState("");
    const [scanMode, setScanMode] = useState<'manual' | 'camera'>('manual');
    const [isScanning, setIsScanning] = useState(false);

    const videoRef = useRef<HTMLVideoElement>(null);
    const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

    // Initialize camera scanner
    useEffect(() => {
        if (scanMode === 'camera' && videoRef.current && isOpen) {
            setIsScanning(true);
            const codeReader = new BrowserMultiFormatReader();
            codeReaderRef.current = codeReader;

            codeReader.decodeFromVideoDevice(null, videoRef.current, (result, error) => {
                if (result) {
                    const scannedCode = result.getText();
                    setBarcode(scannedCode);
                    triggerHaptic('success');
                    setIsScanning(false);
                    setScanMode('manual'); // Switch back to manual to show result
                    handleSearch(undefined, scannedCode);
                }
            }).catch((err) => {
                console.error('Camera error:', err);
                setError('Camera access denied or not available');
                setScanMode('manual');
                setIsScanning(false);
            });

            return () => {
                codeReader.reset();
            };
        }
    }, [scanMode, isOpen]);

    // Cleanup on close
    useEffect(() => {
        if (!isOpen && codeReaderRef.current) {
            codeReaderRef.current.reset();
            setIsScanning(false);
        }
    }, [isOpen]);

    const handleSearch = async (e?: React.FormEvent, scannedBarcode?: string) => {
        e?.preventDefault();
        const codeToSearch = scannedBarcode || barcode.trim();
        if (!codeToSearch) return;

        // If parent provided onScan, delegate to it
        if (onScan) {
            onScan(barcode);
            return;
        }

        setLoading(true);
        setError("");
        setProduct(null);

        try {
            const response = await api.getProductByBarcode(codeToSearch);
            if (response.success && response.data) {
                setProduct(response.data);
            } else {
                setError(response.error || "Product not found. Please check the barcode and try again.");
            }
        } catch (err) {
            setError("Failed to lookup product. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleAddToCart = async () => {
        if (!product) return;

        try {
            await addToCart(product, 1);
            onClose();
        } catch (err) {
            alert("Failed to add to cart");
        }
    };

    const handleViewProduct = () => {
        if (product) {
            router.push(`/products/${product.id}`);
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl animate-scale-in">
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
                            <Barcode className="h-5 w-5 text-primary-600" />
                        </div>
                        <h2 className="text-xl font-bold text-slate-900">Barcode Scanner</h2>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center">
                        <X className="h-5 w-5 text-slate-400" />
                    </button>
                </div>

                <div className="p-6">
                    {/* Mode Toggle */}
                    <div className="flex gap-2 mb-6">
                        <Button
                            type="button"
                            variant={scanMode === 'manual' ? 'primary' : 'outline'}
                            className="flex-1"
                            onClick={() => setScanMode('manual')}
                        >
                            <Keyboard className="h-4 w-4 mr-2" />
                            Manual Entry
                        </Button>
                        <Button
                            type="button"
                            variant={scanMode === 'camera' ? 'primary' : 'outline'}
                            className="flex-1"
                            onClick={() => setScanMode('camera')}
                        >
                            <Camera className="h-4 w-4 mr-2" />
                            Scan Camera
                        </Button>
                    </div>

                    {/* Camera View */}
                    {scanMode === 'camera' && (
                        <div className="mb-6 relative aspect-video bg-black rounded-xl overflow-hidden">
                            <video
                                ref={videoRef}
                                className="w-full h-full object-cover"
                                autoPlay
                                playsInline
                            />
                            {/* Scanning Crosshair Overlay */}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="relative w-64 h-40">
                                    {/* Corner brackets */}
                                    <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-primary-500 rounded-tl-lg" />
                                    <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-primary-500 rounded-tr-lg" />
                                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-primary-500 rounded-bl-lg" />
                                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-primary-500 rounded-br-lg" />

                                    {/* Scanning line animation */}
                                    {isScanning && (
                                        <div className="absolute inset-x-0 top-0 h-1 bg-primary-500 animate-pulse"
                                            style={{ animation: 'scan 2s ease-in-out infinite' }}
                                        />
                                    )}
                                </div>
                            </div>

                            {/* Status Text */}
                            <div className="absolute bottom-4 inset-x-0 text-center">
                                <p className="text-white text-sm font-medium bg-black/50 backdrop-blur-sm px-4 py-2 rounded-full inline-block">
                                    {isScanning ? 'Scanning for barcode...' : 'Position barcode in frame'}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Manual Entry Form */}
                    {scanMode === 'manual' && (
                        <form onSubmit={handleSearch} className="mb-6">
                            <label className="block text-sm font-bold text-slate-700 mb-2">Enter Barcode (EAN-13)</label>
                            <div className="flex gap-2">
                                <Input
                                    value={barcode}
                                    onChange={(e) => setBarcode(e.target.value)}
                                    placeholder="e.g. 5000112576009"
                                    className="flex-1"
                                    autoFocus
                                />
                                <Button type="submit" loading={loading}>
                                    <Search className="h-4 w-4 mr-2" />
                                    Search
                                </Button>
                            </div>
                        </form>
                    )}

                    {error && (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm mb-4">
                            {error}
                        </div>
                    )}

                    {product && (
                        <div className="border-2 border-primary-200 rounded-xl p-4 bg-primary-50">
                            <div className="flex gap-4">
                                {product.image_url && (
                                    <div className="w-20 h-20 flex-shrink-0 relative">
                                        <ImageWithFallback
                                            src={product.image_url}
                                            alt={product.name}
                                            fill
                                            className="rounded-lg object-cover"
                                            fallbackType="product"
                                        />
                                    </div>
                                )}
                                <div className="flex-1">
                                    <h3 className="font-bold text-slate-900 mb-1">{product.name}</h3>
                                    <p className="text-sm text-slate-600 mb-2">{product.description}</p>
                                    <p className="text-2xl font-bold text-primary-600">£{product.our_price.toFixed(2)}</p>
                                </div>
                            </div>

                            <div className="flex gap-2 mt-4 pt-4 border-t border-primary-200">
                                <Button onClick={handleAddToCart} className="flex-1" shine>
                                    <ShoppingCart className="h-4 w-4 mr-2" />
                                    Add to Cart
                                </Button>
                                <Button onClick={handleViewProduct} variant="outline" className="flex-1">
                                    View Details
                                </Button>
                            </div>
                        </div>
                    )}

                    {!product && !error && !loading && (
                        <div className="text-center py-8 text-slate-400">
                            <Barcode className="h-16 w-16 mx-auto mb-3 text-slate-300" />
                            <p className="text-sm">Enter a barcode to find products instantly</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
