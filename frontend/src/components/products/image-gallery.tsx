"use client";

import { useState } from "react";
import { ZoomIn, ChevronLeft, ChevronRight } from "lucide-react";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";

interface ImageGalleryProps {
    images: string[];
    alt: string;
    fallbackText?: string;
}

export function ImageGallery({ images, alt, fallbackText }: ImageGalleryProps) {
    // If no images, use a placeholder array
    const imageList = images.length > 0 ? images : ["/placeholder-product.jpg"];
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [isZoomed, setIsZoomed] = useState(false);
    const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });

    const handlePrev = () => {
        setSelectedIndex((prev) => (prev === 0 ? imageList.length - 1 : prev - 1));
    };

    const handleNext = () => {
        setSelectedIndex((prev) => (prev === imageList.length - 1 ? 0 : prev + 1));
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!isZoomed) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setZoomPosition({ x, y });
    };

    return (
        <div className="space-y-4">
            {/* Main Image */}
            <div
                className="aspect-square relative bg-white rounded-2xl border border-slate-200 overflow-hidden cursor-zoom-in group"
                onMouseEnter={() => setIsZoomed(true)}
                onMouseLeave={() => setIsZoomed(false)}
                onMouseMove={handleMouseMove}
            >
                <div
                    className={`w-full h-full relative transition-transform duration-200 ${isZoomed ? "scale-150" : "scale-100"
                        }`}
                    style={isZoomed ? { transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%` } : undefined}
                >
                    <ImageWithFallback
                        src={imageList[selectedIndex]}
                        alt={`${alt} - Image ${selectedIndex + 1}`}
                        fill
                        className="object-contain"
                        fallbackType="product"
                        fallbackText={fallbackText || alt}
                    />
                </div>

                {/* Zoom Indicator */}
                {!isZoomed && (
                    <div className="absolute bottom-4 right-4 bg-black/50 backdrop-blur text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ZoomIn className="h-3.5 w-3.5" />
                        Hover to zoom
                    </div>
                )}

                {/* Navigation Arrows */}
                {imageList.length > 1 && (
                    <>
                        <button
                            onClick={(e) => { e.stopPropagation(); handlePrev(); }}
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 backdrop-blur rounded-full shadow-lg flex items-center justify-center hover:bg-white transition-colors opacity-0 group-hover:opacity-100"
                        >
                            <ChevronLeft className="h-5 w-5 text-slate-700" />
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); handleNext(); }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 backdrop-blur rounded-full shadow-lg flex items-center justify-center hover:bg-white transition-colors opacity-0 group-hover:opacity-100"
                        >
                            <ChevronRight className="h-5 w-5 text-slate-700" />
                        </button>
                    </>
                )}
            </div>

            {/* Thumbnails */}
            {imageList.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-2">
                    {imageList.map((img, index) => (
                        <button
                            key={index}
                            onClick={() => setSelectedIndex(index)}
                            className={`w-20 h-20 relative rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all ${selectedIndex === index
                                    ? "border-primary-500 ring-2 ring-primary-200 shadow-lg"
                                    : "border-slate-200 hover:border-primary-300"
                                }`}
                        >
                            <ImageWithFallback
                                src={img}
                                alt={`${alt} thumbnail ${index + 1}`}
                                fill
                                className="object-cover"
                                fallbackType="product"
                                fallbackText={fallbackText || alt}
                            />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
