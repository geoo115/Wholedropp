/**
 * Proof of Delivery Upload Page
 * 
 * Photo and signature capture for delivery confirmation
 */

"use client";

import { useState } from "react";
import { Camera, Upload, CheckCircle, Image as ImageIcon, FileText } from "lucide-react";
import { PremiumDataCard } from "@/components/dashboard/premium";
import { Button } from "@/components/ui/button";

interface DeliveryProof {
    orderId: string;
    photos: File[];
    signature?: string;
    notes: string;
}

export default function ProofOfDeliveryPage() {
    const [activeOrder] = useState({
        id: "ORD-12345",
        customer: "John's Bakery",
        address: "123 High Street, London",
    });

    const [proof, setProof] = useState<DeliveryProof>({
        orderId: activeOrder.id,
        photos: [],
        notes: "",
    });

    const [uploading, setUploading] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setProof({
                ...proof,
                photos: [...proof.photos, ...Array.from(e.target.files)],
            });
        }
    };

    const removePhoto = (index: number) => {
        setProof({
            ...proof,
            photos: proof.photos.filter((_, i) => i !== index),
        });
    };

    const handleSubmit = async () => {
        setUploading(true);
        // Mock upload
        await new Promise((resolve) => setTimeout(resolve, 2000));
        setUploading(false);
        setSubmitted(true);
    };

    if (submitted) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center max-w-md">
                    <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle className="h-12 w-12 text-emerald-600" />
                    </div>
                    <h2 className="text-3xl font-bold text-slate-900 mb-3">Delivery Confirmed!</h2>
                    <p className="text-slate-600 mb-6">
                        Proof of delivery has been uploaded for order {activeOrder.id}
                    </p>
                    <Button onClick={() => setSubmitted(false)}>Upload Another</Button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-10">
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                    Proof of Delivery
                </h1>
                <p className="text-slate-500 mt-2 text-lg">Upload photos and capture signatures</p>
            </div>

            {/* Active Order */}
            <div className="p-6 bg-gradient-to-br from-primary-50 to-cyan-50 border border-primary-200 rounded-2xl">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-sm font-semibold text-primary-700 mb-1">Active Delivery</p>
                        <h3 className="text-2xl font-bold text-slate-900 mb-1">{activeOrder.id}</h3>
                        <p className="text-slate-700 dark:text-slate-300">{activeOrder.customer}</p>
                        <p className="text-sm text-slate-600 mt-1">{activeOrder.address}</p>
                    </div>
                    <span className="px-3 py-1.5 bg-emerald-600 text-white text-sm font-semibold rounded-lg">
                        In Progress
                    </span>
                </div>
            </div>

            {/* Photo Upload */}
            <PremiumDataCard title="Delivery Photos" subtitle="Upload photos of delivered items" icon={Camera}>
                <div className="space-y-4">
                    {/* Upload Button */}
                    <input
                        type="file"
                        id="photo-upload"
                        multiple
                        accept="image/*"
                        capture="environment"
                        onChange={handlePhotoUpload}
                        className="hidden"
                    />
                    <label
                        htmlFor="photo-upload"
                        className="flex items-center justify-center gap-2 w-full px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800 transition-colors cursor-pointer"
                    >
                        <Camera className="h-5 w-5" />
                        Take Photo / Upload
                    </label>

                    {/* Photo Grid */}
                    {proof.photos.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            {proof.photos.map((photo, index) => (
                                <div key={index} className="relative group">
                                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden border-2 border-slate-200 dark:border-slate-800 dark:border-slate-800">
                                        <div className="w-full h-full flex items-center justify-center">
                                            <ImageIcon className="h-12 w-12 text-slate-400" />
                                            <p className="absolute bottom-2 left-2 right-2 text-xs text-slate-600 truncate bg-white/80 px-2 py-1 rounded">
                                                {photo.name}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => removePhoto(index)}
                                        className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-sm font-bold"
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {proof.photos.length === 0 && (
                        <div className="p-8 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-center">
                            <Camera className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-sm text-slate-500 dark:text-slate-400">No photos uploaded yet</p>
                            <p className="text-xs text-slate-400 mt-1">Recommended: 2-3 photos</p>
                        </div>
                    )}
                </div>
            </PremiumDataCard>

            {/* Signature */}
            <PremiumDataCard title="Customer Signature" subtitle="Optional signature capture" icon={FileText}>
                <div className="p-8 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-white">
                    <div className="text-center">
                        <FileText className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-sm text-slate-600 mb-2">Signature Pad</p>
                        <p className="text-xs text-slate-400">Coming soon - Digital signature capture</p>
                    </div>
                </div>
            </PremiumDataCard>

            {/* Notes */}
            <PremiumDataCard title="Delivery Notes" subtitle="Optional notes or instructions" icon={FileText}>
                <textarea
                    value={proof.notes}
                    onChange={(e) => setProof({ ...proof, notes: e.target.value })}
                    placeholder="Add any delivery notes (e.g., 'Left at front door', 'Handed to receptionist')"
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                    rows={4}
                />
            </PremiumDataCard>

            {/* Submit Button */}
            <div className="flex gap-3">
                <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                        setProof({ ...proof, photos: [], notes: "" });
                    }}
                >
                    Clear All
                </Button>
                <Button
                    onClick={handleSubmit}
                    loading={uploading}
                    disabled={proof.photos.length === 0}
                    className="flex-1"
                    leftIcon={<Upload className="h-5 w-5" />}
                >
                    {uploading ? "Uploading..." : "Submit Proof"}
                </Button>
            </div>

            {/* Requirements */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <p className="text-sm font-semibold text-amber-900 mb-2">📋 Requirements:</p>
                <ul className="text-xs text-amber-800 space-y-1">
                    <li>• At least 1 photo required</li>
                    <li>• Photos should clearly show delivered items</li>
                    <li>• Include delivery location if possible</li>
                    <li>• Add notes for any special circumstances</li>
                </ul>
            </div>
        </div>
    );
}
