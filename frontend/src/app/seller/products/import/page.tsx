/**
 * Bulk Product Import Page
 * 
 * Enhanced CSV/Excel import with preview and validation
 */

"use client";

import { useState } from "react";
import { Upload, FileText, CheckCircle, XCircle, AlertCircle, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PremiumTable, TableColumn } from "@/components/dashboard/premium";

interface ImportRow {
    rowNumber: number;
    name: string;
    sku: string;
    price: number;
    stock: number;
    category: string;
    status: "valid" | "error" | "warning";
    errors: string[];
}

export default function BulkImportPage() {
    const [file, setFile] = useState<File | null>(null);
    const [importing, setImporting] = useState(false);
    const [previewData, setPreviewData] = useState<ImportRow[]>([]);
    const [showPreview, setShowPreview] = useState(false);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);

            // Mock preview data
            const mockData: ImportRow[] = [
                {
                    rowNumber: 1,
                    name: "Oat Milk - Barista Edition",
                    sku: "OAT-001",
                    price: 2.50,
                    stock: 100,
                    category: "Dairy Alternatives",
                    status: "valid",
                    errors: [],
                },
                {
                    rowNumber: 2,
                    name: "Coffee Beans",
                    sku: "COF-002",
                    price: 15.99,
                    stock: 50,
                    category: "Beverages",
                    status: "valid",
                    errors: [],
                },
                {
                    rowNumber: 3,
                    name: "Invalid Product",
                    sku: "",
                    price: -5,
                    stock: 0,
                    category: "",
                    status: "error",
                    errors: ["SKU is required", "Price must be positive", "Category is required"],
                },
                {
                    rowNumber: 4,
                    name: "Low Stock Product",
                    sku: "LOW-003",
                    price: 10.00,
                    stock: 5,
                    category: "General",
                    status: "warning",
                    errors: ["Stock level is low (less than 10)"],
                },
            ];

            setPreviewData(mockData);
            setShowPreview(true);
        }
    };

    const handleImport = async () => {
        setImporting(true);
        // Mock import process
        await new Promise((resolve) => setTimeout(resolve, 2000));
        setImporting(false);
        // In real app: redirect to products page
    };

    const columns: TableColumn<ImportRow>[] = [
        {
            key: "rowNumber",
            label: "#",
            align: "center",
        },
        {
            key: "status",
            label: "Status",
            align: "center",
            render: (val) => {
                if (val === "valid") {
                    return <CheckCircle className="h-5 w-5 text-emerald-600 mx-auto" />;
                } else if (val === "error") {
                    return <XCircle className="h-5 w-5 text-red-600 mx-auto" />;
                } else {
                    return <AlertCircle className="h-5 w-5 text-amber-600 mx-auto" />;
                }
            },
        },
        {
            key: "name",
            label: "Product Name",
            sortable: true,
        },
        {
            key: "sku",
            label: "SKU",
            sortable: true,
        },
        {
            key: "price",
            label: "Price",
            align: "right",
            sortable: true,
            render: (val) => `£${val.toFixed(2)}`,
        },
        {
            key: "stock",
            label: "Stock",
            align: "right",
            sortable: true,
        },
        {
            key: "category",
            label: "Category",
        },
    ];

    const validCount = previewData.filter((r) => r.status === "valid").length;
    const errorCount = previewData.filter((r) => r.status === "error").length;
    const warningCount = previewData.filter((r) => r.status === "warning").length;

    return (
        <div className="space-y-6 pb-10">
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">Bulk Product Import</h1>
                <p className="text-slate-500 mt-2 text-lg">Import products from CSV or Excel file</p>
            </div>

            {/* Upload Section */}
            {!showPreview && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-dashed border-slate-300 p-12">
                    <div className="text-center">
                        <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Upload className="h-8 w-8 text-primary-600" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-2">Upload Product File</h3>
                        <p className="text-sm text-slate-600 mb-6">
                            Supports CSV and Excel files (max 10MB)
                        </p>

                        <input
                            type="file"
                            id="file-upload"
                            accept=".csv,.xlsx,.xls"
                            onChange={handleFileSelect}
                            className="hidden"
                        />
                        <label
                            htmlFor="file-upload"
                            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors cursor-pointer font-medium"
                        >
                            <FileText className="h-5 w-5" />
                            Choose File
                        </label>

                        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl text-left max-w-md mx-auto">
                            <p className="text-sm font-semibold text-blue-900 mb-2">📄 Template Format:</p>
                            <ul className="text-xs text-blue-800 space-y-1">
                                <li>• name (required)</li>
                                <li>• sku (required)</li>
                                <li>• price (required, positive number)</li>
                                <li>• stock (required, non-negative)</li>
                                <li>• category (required)</li>
                                <li>• description (optional)</li>
                            </ul>
                            <Button variant="outline" size="sm" className="mt-3 w-full" leftIcon={<Download className="h-4 w-4" />}>
                                Download Template
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Preview Section */}
            {showPreview && (
                <div className="space-y-6">
                    {/* Summary Stats */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                            <div className="flex items-center gap-3">
                                <CheckCircle className="h-8 w-8 text-emerald-600" />
                                <div>
                                    <p className="text-2xl font-bold text-emerald-900">{validCount}</p>
                                    <p className="text-sm text-emerald-700">Valid Rows</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                            <div className="flex items-center gap-3">
                                <AlertCircle className="h-8 w-8 text-amber-600" />
                                <div>
                                    <p className="text-2xl font-bold text-amber-900">{warningCount}</p>
                                    <p className="text-sm text-amber-700">Warnings</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                            <div className="flex items-center gap-3">
                                <XCircle className="h-8 w-8 text-red-600" />
                                <div>
                                    <p className="text-2xl font-bold text-red-900">{errorCount}</p>
                                    <p className="text-sm text-red-700">Errors</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Preview Table */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">Import Preview</h3>
                                    <p className="text-sm text-slate-600 mt-1">
                                        {file?.name} • {previewData.length} rows
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Button variant="outline" onClick={() => setShowPreview(false)}>
                                        Cancel
                                    </Button>
                                    <Button
                                        onClick={handleImport}
                                        loading={importing}
                                        disabled={errorCount > 0}
                                    >
                                        {importing ? "Importing..." : `Import ${validCount} Products`}
                                    </Button>
                                </div>
                            </div>
                        </div>

                        <div className="p-6">
                            <PremiumTable columns={columns} data={previewData} rowKey="rowNumber" />

                            {/* Error Details */}
                            {previewData.some((r) => r.errors.length > 0) && (
                                <div className="mt-6 space-y-3">
                                    <h4 className="font-semibold text-slate-900 dark:text-white">Validation Issues:</h4>
                                    {previewData
                                        .filter((r) => r.errors.length > 0)
                                        .map((row) => (
                                            <div key={row.rowNumber} className="p-3 bg-red-50 border border-red-200 rounded-lg">
                                                <p className="text-sm font-semibold text-red-900 mb-1">
                                                    Row {row.rowNumber}: {row.name || "Unnamed Product"}
                                                </p>
                                                <ul className="text-xs text-red-800 space-y-0.5">
                                                    {row.errors.map((error, i) => (
                                                        <li key={i}>• {error}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
