"use client";

import { useEffect, useState, useRef } from 'react';
import { Camera, CameraResultType } from '@capacitor/camera';
import { isNative } from '@/lib/capacitor';
import { BrowserMultiFormatReader } from '@zxing/library';
import { Button } from '@/components/ui/button';
import { Scan, X } from 'lucide-react';
import { toast } from 'sonner';

interface BarcodeScannerProps {
    onScan: (result: string) => void;
    onClose: () => void;
    isOpen: boolean;
}

export function BarcodeScanner({ onScan, onClose, isOpen }: BarcodeScannerProps) {
    const [error, setError] = useState<string | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const controlsRef = useRef<BrowserMultiFormatReader | null>(null);

    useEffect(() => {
        if (!isOpen) {
            stopScanning();
            return;
        }

        if (isNative) {
            startNativeScan();
        } else {
            startWebScan();
        }

        return () => {
            stopScanning();
        };
    }, [isOpen]);

    const startNativeScan = async () => {
        try {
            // In a real native implementation, we would use a dedicated barcode plugin 
            // like @capacitor-community/barcode-scanner or phonegap-plugin-barcodescanner
            // because @capacitor/camera is mainly for taking photos.
            // Only @capacitor/camera is installed, not a native barcode plugin, so
            // the native path falls back to the web scanner, which works in the WebView.

            const image = await Camera.getPhoto({
                quality: 90,
                allowEditing: false,
                resultType: CameraResultType.Base64
            });

            // Here we would send image to OCR/Barcode service.
            // Since we don't have that locally, let's fallback to web scanner logic 
            // or notify user to use web version for now if Camera is photo-only.
            toast.info("Native barcode scanning via Camera plugin requires specific ML Kit adapter. Falling back to web scanner.");
            startWebScan();

        } catch (e) {
            console.error(e);
            onClose();
        }
    };

    const startWebScan = async () => {
        try {
            const codeReader = new BrowserMultiFormatReader();
            controlsRef.current = codeReader;

            const videoInputDevices = await codeReader.listVideoInputDevices();
            if (videoInputDevices.length === 0) {
                setError('No camera found');
                return;
            }

            // Use the first device (usually back camera on mobile if environment facing)
            // or specific constraint.
            await codeReader.decodeFromVideoDevice(
                null, // default device
                videoRef.current!,
                (result, err) => {
                    if (result) {
                        onScan(result.getText());
                        stopScanning();
                        onClose();
                    }
                }
            );
        } catch (err) {
            console.error(err);
            setError('Failed to start camera');
        }
    };

    const stopScanning = () => {
        if (controlsRef.current) {
            controlsRef.current.reset();
            controlsRef.current = null;
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center">
            <Button
                variant="ghost"
                className="absolute top-4 right-4 text-white"
                onClick={onClose}
            >
                <X className="h-6 w-6" />
            </Button>

            <div className="relative w-full max-w-md aspect-square bg-black overflow-hidden rounded-lg border-2 border-white/20 mx-4">
                {/* Web Scanner Video Element */}
                <video
                    ref={videoRef}
                    className="w-full h-full object-cover"
                />

                {/* Overlay Guide */}
                <div className="absolute inset-0 border-2 border-primary-500/50 m-12 rounded-lg animate-pulse" />

                {error && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                        <p className="text-white text-center p-4">{error}</p>
                    </div>
                )}
            </div>

            <p className="text-white mt-8 text-sm opacity-80">
                Align barcode within frame
            </p>
        </div>
    );
}
