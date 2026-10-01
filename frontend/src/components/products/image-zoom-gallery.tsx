'use client';

import { useState } from 'react';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { ZoomIn, ZoomOut, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ImageZoomGalleryProps {
    images: string[];
    productName: string;
}

export function ImageZoomGallery({ images, productName }: ImageZoomGalleryProps) {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [isZoomed, setIsZoomed] = useState(false);
    const [isLightbox, setIsLightbox] = useState(false);
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!isZoomed) return;

        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        setMousePosition({ x, y });
    };

    const nextImage = () => {
        setSelectedIndex((prev) => (prev + 1) % images.length);
    };

    const prevImage = () => {
        setSelectedIndex((prev) => (prev - 1 + images.length) % images.length);
    };

    return (
        <>
            {/* Main Gallery */}
            <div className="space-y-4">
                {/* Main Image with Zoom */}
                <div
                    className="relative aspect-square rounded-xl overflow-hidden bg-white border border-slate-200 group"
                    onMouseEnter={() => setIsZoomed(true)}
                    onMouseLeave={() => setIsZoomed(false)}
                    onMouseMove={handleMouseMove}
                    onClick={() => setIsLightbox(true)}
                >
                    <ImageWithFallback
                        src={images[selectedIndex]}
                        alt={`${productName} - Image ${selectedIndex + 1}`}
                        fill
                        className={cn(
                            "object-contain p-4 transition-transform duration-200 cursor-zoom-in",
                            isZoomed && "scale-150"
                        )}
                        style={
                            isZoomed
                                ? {
                                    transformOrigin: `${mousePosition.x}% ${mousePosition.y}%`,
                                }
                                : undefined
                        }
                        fallbackType="product"
                    />

                    {/* Zoom Icon Hint */}
                    <div className={cn(
                        "absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-lg p-2 shadow-md transition-opacity",
                        isZoomed ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    )}>
                        {isZoomed ? (
                            <ZoomOut className="h-5 w-5 text-slate-700" />
                        ) : (
                            <ZoomIn className="h-5 w-5 text-slate-700" />
                        )}
                    </div>

                    {/* Click to view full screen hint */}
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-3 py-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                        Click to enlarge
                    </div>
                </div>

                {/* Thumbnail Grid */}
                {images.length > 1 && (
                    <div className="grid grid-cols-4 gap-2">
                        {images.map((image, idx) => (
                            <button
                                key={idx}
                                onClick={() => setSelectedIndex(idx)}
                                className={cn(
                                    "relative aspect-square rounded-lg overflow-hidden border-2 transition-all hover:scale-105",
                                    selectedIndex === idx
                                        ? "border-primary-500 ring-2 ring-primary-200"
                                        : "border-slate-200 hover:border-slate-300"
                                )}
                            >
                                <ImageWithFallback
                                    src={image}
                                    alt={`${productName} thumbnail ${idx + 1}`}
                                    fill
                                    className="object-contain p-1"
                                    fallbackType="product"
                                />
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Lightbox Modal */}
            {isLightbox && (
                <div
                    className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
                    onClick={() => setIsLightbox(false)}
                >
                    {/* Close Button */}
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsLightbox(false);
                        }}
                        className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-10"
                    >
                        <X className="h-6 w-6" />
                    </button>

                    {/* Image Counter */}
                    <div className="absolute top-4 left-4 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full text-white text-sm">
                        {selectedIndex + 1} / {images.length}
                    </div>

                    {/* Navigation Arrows */}
                    {images.length > 1 && (
                        <>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    prevImage();
                                }}
                                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
                            >
                                <ChevronLeft className="h-6 w-6" />
                            </button>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    nextImage();
                                }}
                                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
                            >
                                <ChevronRight className="h-6 w-6" />
                            </button>
                        </>
                    )}

                    {/* Main Image */}
                    <div
                        className="relative w-full max-w-5xl aspect-square"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <ImageWithFallback
                            src={images[selectedIndex]}
                            alt={`${productName} - Full size ${selectedIndex + 1}`}
                            fill
                            className="object-contain"
                            fallbackType="product"
                        />
                    </div>

                    {/* Thumbnail Strip */}
                    {images.length > 1 && (
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 bg-black/50 backdrop-blur-sm p-2 rounded-lg max-w-full overflow-x-auto">
                            {images.map((image, idx) => (
                                <button
                                    key={idx}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedIndex(idx);
                                    }}
                                    className={cn(
                                        "relative w-16 h-16 rounded-md overflow-hidden border-2 flex-shrink-0 transition-all",
                                        selectedIndex === idx
                                            ? "border-white scale-110"
                                            : "border-white/30 hover:border-white/60"
                                    )}
                                >
                                    <ImageWithFallback
                                        src={image}
                                        alt={`Thumbnail ${idx + 1}`}
                                        fill
                                        className="object-contain p-1"
                                        fallbackType="product"
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </>
    );
}
