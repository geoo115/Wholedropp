"use client";

import { useState, useRef } from "react";
import { X, Upload, FileText, AlertCircle, Check, Loader2 } from "lucide-react";

interface ProductImportModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

export function ProductImportModal({ onClose, onSuccess }: ProductImportModalProps) {
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successCount, setSuccessCount] = useState<number | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setError(null);
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError("Please select a file");
            return;
        }

        setLoading(true);
        setError(null);

        const formData = new FormData();
        formData.append("file", file);

        try {
            const res = await fetch("/api/v1/seller/products/import", {
                method: "POST",
                credentials: "include",
                body: formData
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Failed to upload");
            }

            const data = await res.json();
            setSuccessCount(data.count);
            setTimeout(() => {
                onSuccess();
                onClose();
            }, 2000);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                    <h2 className="text-xl font-bold text-slate-900">Import Products</h2>
                    <button onClick={onClose} className="p-2 -mr-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-50 transition-colors">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {successCount !== null ? (
                        <div className="text-center py-8">
                            <div className="w-16 h-16 bg-success-50 text-success-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Check className="h-8 w-8" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mb-2">Import Successful!</h3>
                            <p className="text-slate-600">{successCount} products added to your catalog.</p>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-4">
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${file ? "border-primary-500 bg-primary-50/50" : "border-slate-200 hover:border-primary-400 hover:bg-slate-50"
                                        }`}
                                >
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileChange}
                                        accept=".csv"
                                        className="hidden"
                                    />
                                    <div className="w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center mx-auto mb-4 text-primary-600">
                                        <Upload className="h-6 w-6" />
                                    </div>
                                    {file ? (
                                        <div>
                                            <p className="font-semibold text-primary-900 mb-1">{file.name}</p>
                                            <p className="text-xs text-primary-600">{(file.size / 1024).toFixed(1)} KB</p>
                                        </div>
                                    ) : (
                                        <div>
                                            <p className="font-medium text-slate-900 mb-1">Click to upload CSV</p>
                                            <p className="text-sm text-slate-500">or drag and drop here</p>
                                        </div>
                                    )}
                                </div>

                                <div className="text-xs text-slate-500 bg-slate-50 p-4 rounded-lg">
                                    <p className="font-medium mb-2 text-slate-700">CSV Requirements:</p>
                                    <ul className="space-y-1 list-disc pl-4">
                                        <li>Header row is required (but ignored by index)</li>
                                        <li>Columns: Name, SKU, Description, Price, Stock, Category, Barcode, VAT Rate</li>
                                    </ul>
                                </div>

                                {error && (
                                    <div className="flex items-center gap-3 p-4 bg-danger-50 text-danger-700 rounded-xl text-sm">
                                        <AlertCircle className="h-5 w-5 flex-shrink-0" />
                                        <p>{error}</p>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    onClick={onClose}
                                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleUpload}
                                    disabled={!file || loading}
                                    className="btn-primary px-6 py-2 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                                    {loading ? "Importing..." : "Import Products"}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
