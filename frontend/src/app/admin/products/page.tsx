"use client";

import React, { useState, useEffect, useRef } from "react";
import { formatGBP } from "@/lib/utils";
import { api, Product, Vendor } from "@/lib/api";
import {
    Package,
    Search,
    Filter,
    MoreVertical,
    AlertCircle,
    CheckCircle2,
    Plus,
    TrendingUp,
    Tag,
    Loader2,
    Download,
    Upload,
    X,
    Trash2,
    Archive
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useBulkSelection } from "@/hooks/use-bulk-selection";
import { BulkActionBar } from "@/components/admin/bulk-action-bar";
import { toast } from "sonner";

export default function AdminProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");

    // Import Modal State
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [importVendorId, setImportVendorId] = useState<number>(0);
    const [importFile, setImportFile] = useState<File | null>(null);
    const [importing, setImporting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const filteredProducts = Array.isArray(products) ? products.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase())
    ) : [];

    // Bulk Selection Hook
    const {
        selectedIds,
        toggleSelection,
        toggleAll,
        clearSelection,
        isSelected,
        allSelected,
        someSelected
    } = useBulkSelection(filteredProducts);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const [productsRes, vendorsRes] = await Promise.all([
                api.admin.getProducts({ page: 1, page_size: 100 }),
                api.admin.getVendors()
            ]);

            if (productsRes.success && productsRes.data) {
                setProducts(productsRes.data);
            }
            if (vendorsRes.success && vendorsRes.data) {
                setVendors(vendorsRes.data);
            }
        } catch (err) {
            console.error("Failed to load data", err);
        } finally {
            setLoading(false);
        }
    };

    const handleImport = async () => {
        if (!importFile || !importVendorId) return;

        setImporting(true);
        try {
            const response = await api.admin.importProducts(importFile, importVendorId);
            if (response.success) {
                alert(`Successfully imported ${response.data?.imported} products`);
                setIsImportOpen(false);
                setImportFile(null);
                setImportVendorId(0);
                loadData();
            } else {
                alert("Import failed: " + response.error);
            }
        } catch (err) {
            console.error(err);
            alert("Import failed");
        } finally {
            setImporting(false);
        }
    };

    const stats = {
        total: products.length,
        active: products.length,
        lowStock: products.filter(p => (p.stock_quantity || 0) < 20).length,
        totalValue: products.reduce((acc, p) => acc + (p.our_price * (p.stock_quantity || 0)), 0)
    };

    const handleExport = (idsToExport?: Set<number | string>) => {
        const productsToExport = idsToExport && idsToExport.size > 0
            ? products.filter(p => idsToExport.has(p.id))
            : products;

        if (productsToExport.length === 0) return;

        const headers = ["ID", "Vendor ID", "SKU", "Name", "Category", "Price", "Stock"];
        const csvContent = [
            headers.join(","),
            ...productsToExport.map(p => [
                p.id,
                p.vendor_id,
                p.sku,
                `"${p.name.replace(/"/g, '""')}"`,
                p.category_name,
                p.our_price,
                p.stock_quantity
            ].join(","))
        ].join("\n");

        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `products_export_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleBulkDelete = () => {
        if (!confirm(`Are you sure you want to delete ${selectedIds.size} products?`)) return;
        toast.info(`Deleted ${selectedIds.size} products (Simulation)`);
        clearSelection();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in relative pb-16">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Master Catalog</h1>
                    <p className="text-slate-500 mt-1">
                        Global inventory management across all vendors.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIsImportOpen(true)}>
                        <Upload className="h-4 w-4 mr-2" />
                        Import CSV
                    </Button>
                    <Link href="/admin/products/new">
                        <Button variant="primary">
                            <Plus className="h-4 w-4 mr-2" />
                            Add Product
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Import Modal */}
            {isImportOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-md p-6 relative animate-in zoom-in-95">
                        <button
                            onClick={() => setIsImportOpen(false)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:text-slate-400"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        <h2 className="text-xl font-bold text-slate-900 mb-4">Import Products</h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Select Vendor</label>
                                <select
                                    value={importVendorId}
                                    onChange={(e) => setImportVendorId(Number(e.target.value))}
                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-slate-800 dark:text-white dark:border-slate-700"
                                >
                                    <option value={0}>-- Select Vendor --</option>
                                    {vendors.map(v => (
                                        <option key={v.id} value={v.id}>{v.business_name || v.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">CSV/Excel File</label>
                                <input
                                    type="file"
                                    accept=".csv,.xlsx,.xls"
                                    onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                                    className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                                />
                            </div>

                            <div className="pt-2 flex justify-end gap-2">
                                <Button variant="ghost" onClick={() => setIsImportOpen(false)}>Cancel</Button>
                                <Button
                                    onClick={handleImport}
                                    disabled={!importFile || !importVendorId || importing}
                                >
                                    {importing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                                    Start Import
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 p-5 border-l-4 border-l-primary-500">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Products</span>
                        <Package className="h-5 w-5 text-primary-500" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 p-5 border-l-4 border-l-green-500">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Active Listings</span>
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.active}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 p-5 border-l-4 border-l-red-500">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Low Stock Issues</span>
                        <AlertCircle className="h-5 w-5 text-red-500" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.lowStock}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 p-5 border-l-4 border-l-blue-500">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Inventory Value</span>
                        <TrendingUp className="h-5 w-5 text-blue-500" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatGBP(stats.totalValue)}</p>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 p-4">
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                    <div className="flex-1 relative w-full">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search products by name, SKU, or vendor..."
                            className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => handleExport()}>
                            <Download className="h-4 w-4 mr-2" /> Export
                        </Button>
                        <Button variant="secondary">
                            <Filter className="h-4 w-4 mr-2" /> Filters
                        </Button>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                {filteredProducts.length > 0 ? (
                    <div className="overflow-x-auto max-h-[600px] border border-slate-200 rounded-lg">
                        <table className="w-full text-sm text-left relative">
                            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 sticky top-0 z-10 shadow-sm">
                                <tr>
                                    <th className="w-[40px] px-3 py-2.5 bg-slate-50">
                                        <input
                                            type="checkbox"
                                            className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
                                            checked={allSelected || someSelected}
                                            ref={input => {
                                                if (input) input.indeterminate = someSelected;
                                            }}
                                            onChange={toggleAll}
                                        />
                                    </th>
                                    <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50">Product Info</th>
                                    <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50">Vendor ID</th>
                                    <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50">Price (WHSL)</th>
                                    <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50">Stock</th>
                                    <th className="text-right py-2.5 px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredProducts.map(product => (
                                    <tr
                                        key={product.id}
                                        className={`hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors group ${isSelected(product.id) ? 'bg-primary-50/50 hover:bg-primary-50/80' : ''}`}
                                    >
                                        <td className="px-3 py-2.5">
                                            <input
                                                type="checkbox"
                                                className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
                                                checked={isSelected(product.id)}
                                                onChange={() => toggleSelection(product.id)}
                                            />
                                        </td>
                                        <td className="py-2.5 px-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-200 dark:border-slate-700">
                                                    {product.image_url ? (
                                                        <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <Package className="h-4 w-4 text-slate-400" />
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-slate-900 text-sm leading-tight">{product.name}</p>
                                                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                                                        <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">{product.sku}</span>
                                                        <span>•</span>
                                                        <span className="flex items-center gap-1"><Tag className="h-3 w-3" /> {product.category_name || "General"}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-2.5 px-3 text-xs font-medium text-slate-600 dark:text-slate-400">
                                            #{product.vendor_id}
                                        </td>
                                        <td className="py-2.5 px-3 text-sm font-semibold text-slate-900 tabular-nums">
                                            {formatGBP(product.our_price)}
                                        </td>
                                        <td className="py-2.5 px-3">
                                            {(product.stock_quantity || 0) < 20 ? (
                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 text-xs font-bold border border-red-100 dark:border-red-900">
                                                    <AlertCircle className="h-3 w-3" /> {product.stock_quantity}
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-medium border border-slate-200 dark:border-slate-700">
                                                    {product.stock_quantity}
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-2.5 px-3 text-right">
                                            <Link href={`/admin/products/${product.id}`}><button className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors opacity-0 group-hover:opacity-100">
                                                <MoreVertical className="h-4 w-4" />
                                            </button></Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="p-12 text-center">
                        <Package className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-900 font-medium">No products found</p>
                    </div>
                )}
            </div>

            <BulkActionBar
                selectedCount={selectedIds.size}
                onClearSelection={clearSelection}
                actions={[
                    {
                        label: 'Export Selected',
                        icon: Download,
                        onClick: () => handleExport(selectedIds)
                    },
                    {
                        label: 'Archive',
                        icon: Archive,
                        onClick: () => toast.info('Archive feature coming soon')
                    },
                    {
                        label: 'Delete',
                        icon: Trash2,
                        variant: 'destructive',
                        onClick: handleBulkDelete
                    }
                ]}
            />
        </div>
    );
}