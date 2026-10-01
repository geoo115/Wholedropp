"use client";

import { useState, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Upload, CheckCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { api } from "@/lib/api";

interface ProofOfDeliveryProps {
    orderId: number;
    onComplete: (proofUrl: string, otp: string) => Promise<void>;
}

export default function ProofOfDelivery({ orderId, onComplete }: ProofOfDeliveryProps) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [otp, setOtp] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleUploadAndComplete = async () => {
        if (!file) {
            toast({
                title: "Photo required",
                description: "Please take a photo required for proof of delivery.",
                variant: "destructive"
            });
            return;
        }

        if (!otp || otp.length < 4) {
            toast({
                title: "OTP Required",
                description: "Please enter the delivery OTP provided by the customer.",
                variant: "destructive"
            });
            return;
        }

        setLoading(true);

        try {
            // 1. Upload Image
            const uploadRes = await api.driver.uploadProof(orderId, file, 'photo');

            if (!uploadRes.success || !uploadRes.data) {
                throw new Error(uploadRes.error || "Failed to upload image");
            }

            const proofUrl = uploadRes.data.url;

            // 2. Call Complete
            await onComplete(proofUrl, otp);

            setOpen(false);
            setFile(null);
            setOtp("");
            toast({
                title: "Delivery Completed",
                description: "Proof of delivery uploaded successfully.",
            });

        } catch (error) {
            console.error(error);
            toast({
                title: "Error",
                description: "Failed to complete delivery. Please try again.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="w-full bg-green-600 hover:bg-green-700">
                    <CheckCircle className="w-4 h-4 mr-2" /> Complete Delivery
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Complete Delivery</DialogTitle>
                    <DialogDescription>
                        Please provide proof of delivery to complete this order.
                    </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-6 py-4">
                    <div className="grid w-full items-center gap-2">
                        <Label htmlFor="otp">Customer OTP</Label>
                        <Input
                            id="otp"
                            placeholder="Enter 4-digit PIN"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            maxLength={6}
                            className="text-center text-lg tracking-widest"
                        />
                    </div>
                    <div className="grid w-full items-center gap-2">
                        <Label htmlFor="picture">Photo Proof</Label>
                        <div
                            className="border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {file ? (
                                <div className="relative w-full aspect-video bg-black rounded overflow-hidden">
                                    <img
                                        src={URL.createObjectURL(file)}
                                        alt="Preview"
                                        className="w-full h-full object-contain"
                                    />
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        className="absolute top-2 right-2"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setFile(null);
                                        }}
                                    >
                                        Remove
                                    </Button>
                                </div>
                            ) : (
                                <>
                                    <Upload className="h-10 w-10 text-slate-400 mb-2" />
                                    <p className="text-sm text-slate-500 text-center">
                                        Click to upload or take a photo
                                    </p>
                                </>
                            )}
                            <Input
                                id="picture"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                capture="environment"
                            />
                        </div>
                    </div>
                </div>
                <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleUploadAndComplete} disabled={!file || !otp || loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Confirm
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
