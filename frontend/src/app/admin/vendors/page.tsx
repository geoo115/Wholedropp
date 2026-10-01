"use client";

import { useEffect, useState, useMemo } from "react";
import { api, Vendor } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { VendorStatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Plus, ArrowLeft, Check, X, Building2, Calendar, TrendingUp, Download, Loader2, RefreshCw,
  Search, Grid, List, Pencil, MoreHorizontal
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // View & Filter State
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "suspended">("all");
  const [sortOption, setSortOption] = useState<"newest" | "oldest" | "rating" | "orders" | "revenue">("newest");

  // Action State
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Create Vendor State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [newVendor, setNewVendor] = useState({
    name: "",
    contact_name: "",
    contact_email: "",
    commission_rate: 10,
    password: "",
  });

  // Edit Vendor State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    loadVendors();
  }, [filter]);

  const loadVendors = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.admin.getVendors({
        status: filter === "all" ? undefined : filter,
      });
      if (response.success && response.data) {
        setVendors(response.data);
      } else {
        setVendors([]);
      }
    } catch (err) {
      console.error("Failed to load vendors", err);
      setError("Failed to load vendors. Please try again.");
      toast.error("Failed to load vendors");
    } finally {
      setLoading(false);
    }
  };

  // Filtered & Sorted Vendors
  const processedVendors = useMemo(() => {
    let result = [...vendors];

    // Search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(v =>
        (v.name?.toLowerCase().includes(q) || "") ||
        (v.contact_email?.toLowerCase().includes(q) || "") ||
        (v.id.toString().includes(q))
      );
    }

    // Sort
    result.sort((a, b) => {
      switch (sortOption) {
        case "newest": return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case "oldest": return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case "rating": return (b.rating || 0) - (a.rating || 0);
        case "orders": return (b.total_orders || 0) - (a.total_orders || 0);
        case "revenue": return (b.revenue || 0) - (a.revenue || 0);
        default: return 0;
      }
    });

    return result;
  }, [vendors, searchQuery, sortOption]);

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    try {
      const response = await api.admin.createVendor(newVendor);
      if (response.success) {
        toast.success("Vendor created successfully");
        setIsCreateOpen(false);
        setNewVendor({ name: "", contact_name: "", contact_email: "", commission_rate: 10, password: "" });
        loadVendors();
      } else {
        toast.error(response.error || "Failed to create vendor");
      }
    } catch (err) {
      console.error("Failed to create vendor", err);
      toast.error("Failed to create vendor");
    } finally {
      setCreateLoading(false);
    }
  };

  const openEditDialog = (vendor: Vendor) => {
    setEditingVendor(vendor);
    setIsEditOpen(true);
  };

  const handleEditVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVendor) return;

    setEditLoading(true);
    try {
      const response = await api.admin.updateVendor(editingVendor.id, {
        name: editingVendor.name,
        contact_name: editingVendor.contact_name,
        contact_email: editingVendor.contact_email,
        commission_rate: editingVendor.commission_rate,
        description: editingVendor.description,
        status: editingVendor.status, // Allow status update via edit too
      });
      if (response.success) {
        toast.success("Vendor updated successfully");
        setIsEditOpen(false);
        setEditingVendor(null);
        loadVendors();
      } else {
        toast.error(response.error || "Failed to update vendor");
      }
    } catch (err) {
      console.error("Failed to update vendor", err);
      toast.error("Failed to update vendor");
    } finally {
      setEditLoading(false);
    }
  };

  const handleApprove = async (vendorId: number) => {
    setActionLoading(vendorId);
    try {
      const response = await api.admin.approveVendor(vendorId);
      if (response.success) {
        toast.success("Vendor approved successfully");
        loadVendors();
      } else {
        toast.error(response.error || "Failed to approve vendor");
      }
    } catch (err) {
      console.error("Failed to approve vendor", err);
      toast.error("Failed to approve vendor");
    } finally {
      setActionLoading(null);
    }
  };

  const handleSuspend = async (vendorId: number) => {
    const reason = prompt("Enter reason for suspension:");
    if (!reason) return;

    setActionLoading(vendorId);
    try {
      const response = await api.admin.suspendVendor(vendorId, reason);
      if (response.success) {
        toast.success("Vendor suspended");
        loadVendors();
      } else {
        toast.error(response.error || "Failed to suspend vendor");
      }
    } catch (err) {
      console.error("Failed to suspend vendor", err);
      toast.error("Failed to suspend vendor");
    } finally {
      setActionLoading(null);
    }
  };

  const handleExport = () => {
    if (vendors.length === 0) {
      toast.error("No vendors to export");
      return;
    }
    const headers = ["ID", "Business Name", "Status", "Joined Date", "Orders", "Rating", "Contact Email"];
    const csvContent = [
      headers.join(","),
      ...processedVendors.map((vendor) =>
        [
          vendor.id,
          `"${vendor.name || "N/A"}"`,
          vendor.status,
          vendor.created_at ? new Date(vendor.created_at).toLocaleDateString() : "N/A",
          vendor.total_orders || 0,
          vendor.rating || 0,
          vendor.contact_email || "N/A"
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `vendors_export_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Export downloaded");
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A";
    try {
      return new Date(dateStr).toLocaleDateString("en-GB", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "Invalid Date";
    }
  };

  const filterTabs = [
    { key: "all", label: "All Vendors" },
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved" },
    { key: "suspended", label: "Suspended" },
  ] as const;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 transition-colors"
          aria-label="Back to Dashboard"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm font-medium">Dashboard</span>
        </Link>
      </div>

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Vendor Management</h1>
          <p className="text-slate-500 mt-1">Manage platform vendors, approvals, and performance.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button leftIcon={<Plus className="h-4 w-4" />}>
                Invite Vendor
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite New Vendor</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateVendor} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Business Name</Label>
                  <Input
                    id="name"
                    value={newVendor.name}
                    onChange={(e) => setNewVendor({ ...newVendor, name: e.target.value })}
                    required
                  />
                </div>
                {/* ... existing fields ... */}
                <div className="space-y-2">
                  <Label htmlFor="contact_email">Email Address</Label>
                  <Input
                    id="contact_email"
                    type="email"
                    value={newVendor.contact_email}
                    onChange={(e) => setNewVendor({ ...newVendor, contact_email: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Temporary Password</Label>
                  <Input
                    id="password"
                    value={newVendor.password}
                    onChange={(e) => setNewVendor({ ...newVendor, password: e.target.value })}
                    required
                  />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                  <Button type="submit" loading={createLoading}>Invite</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Button variant="outline" size="sm" onClick={handleExport} leftIcon={<Download className="h-4 w-4" />}>
            Export
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Search */}
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search vendors..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Filter Tabs (Inline) */}
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${filter === tab.key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700 dark:text-slate-300"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sort */}
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as any)}
            className="h-9 rounded-md border border-slate-200 dark:border-slate-800 text-sm px-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="rating">Highest Rated</option>
            <option value="orders">Most Orders</option>
            <option value="revenue">Highest Revenue</option>
          </select>

          {/* View Toggle */}
          <div className="flex border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2 ${viewMode === "grid" ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white" : "bg-white text-slate-400 hover:text-slate-600 dark:text-slate-400"}`}
            >
              <Grid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-2 ${viewMode === "table" ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white" : "bg-white text-slate-400 hover:text-slate-600 dark:text-slate-400"}`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-24 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      ) : processedVendors.length === 0 ? (
        <EmptyState
          type="vendors"
          title="No Vendors Found"
          description={searchQuery ? "Try adjusting your search query." : "No vendors match the current filter."}
          actionLabel="Clear Search"
          onAction={() => { setSearchQuery(""); setFilter("all"); }}
        />
      ) : (
        <>
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {processedVendors.map((vendor) => (
                <div key={vendor.id} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 hover:shadow-lg transition-all group relative">
                  {/* Absolute Edit Button */}
                  <button
                    onClick={() => openEditDialog(vendor)}
                    className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:bg-slate-800 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-100 dark:border-slate-800">
                      {vendor.logo_url ? (
                        <img src={vendor.logo_url} alt={vendor.name} className="w-full h-full object-cover" />
                      ) : (
                        <Building2 className="h-8 w-8 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-lg line-clamp-1">{vendor.name}</h3>
                      <div className="flex items-center gap-2 text-sm mt-1">
                        <VendorStatusBadge status={vendor.status as any} />
                        <span className="text-slate-400 text-xs">• ID: {vendor.id}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4 py-4 border-t border-slate-100 dark:border-slate-800 border-b">
                    <div>
                      <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold">Orders</div>
                      <div className="text-lg font-bold text-slate-900 dark:text-white">{vendor.total_orders || 0}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold">Rating</div>
                      <div className="flex items-center gap-1">
                        <span className="text-amber-500 text-sm">★</span>
                        <span className="text-lg font-bold text-slate-900 dark:text-white">{vendor.rating?.toFixed(1) || "N/A"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500 dark:text-slate-400">Contact</span>
                      <span className="font-medium text-slate-900 truncate max-w-[150px]">{vendor.contact_name || "N/A"}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500 dark:text-slate-400">Email</span>
                      <span className="font-medium text-slate-900 truncate max-w-[150px]">{vendor.contact_email || "N/A"}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500 dark:text-slate-400">Joined</span>
                      <span className="font-medium text-slate-900 dark:text-white">{formatDate(vendor.created_at)}</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Link href={`/admin/vendors/${vendor.id}`} className="flex-1">
                      <Button variant="outline" className="w-full">View</Button>
                    </Link>
                    {vendor.status === "pending" && (
                      <Button onClick={() => handleApprove(vendor.id)} className="bg-emerald-600 hover:bg-emerald-700 flex-1">Approve</Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 text-slate-500 font-medium">
                    <tr>
                      <th className="px-6 py-4">Vendor</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Stats</th>
                      <th className="px-6 py-4">Contact</th>
                      <th className="px-6 py-4">Joined</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {processedVendors.map((vendor) => (
                      <tr key={vendor.id} className="hover:bg-slate-50 dark:bg-slate-800/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-200 dark:border-slate-800">
                              {vendor.logo_url ? (
                                <img src={vendor.logo_url} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <Building2 className="h-5 w-5 text-slate-400" />
                              )}
                            </div>
                            <div>
                              <div className="font-medium text-slate-900 dark:text-white">{vendor.name}</div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">ID: {vendor.id}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <VendorStatusBadge status={vendor.status as any} />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-4">
                            <div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">Orders</div>
                              <div className="font-medium">{vendor.total_orders || 0}</div>
                            </div>
                            <div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">Rating</div>
                              <div className="font-medium">{vendor.rating?.toFixed(1) || "-"}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-slate-900 dark:text-white">{vendor.contact_name || "-"}</div>
                          <div className="text-slate-500 text-xs">{vendor.contact_email}</div>
                        </td>
                        <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                          {formatDate(vendor.created_at)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button variant="ghost" size="sm" onClick={() => openEditDialog(vendor)}>
                              <Pencil className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreHorizontal className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <Link href={`/admin/vendors/${vendor.id}`}>
                                  <DropdownMenuItem>View Details</DropdownMenuItem>
                                </Link>
                                {vendor.status === "pending" && (
                                  <DropdownMenuItem onClick={() => handleApprove(vendor.id)} className="text-emerald-600">
                                    Approve Vendor
                                  </DropdownMenuItem>
                                )}
                                {vendor.status === "approved" && (
                                  <DropdownMenuItem onClick={() => handleSuspend(vendor.id)} className="text-rose-600">
                                    Suspend Vendor
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Vendor</DialogTitle>
          </DialogHeader>
          {editingVendor && (
            <form onSubmit={handleEditVendor} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Business Name</Label>
                <Input
                  id="edit-name"
                  value={editingVendor.name}
                  onChange={(e) => setEditingVendor({ ...editingVendor, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-contact">Contact Name</Label>
                <Input
                  id="edit-contact"
                  value={editingVendor.contact_name || ""}
                  onChange={(e) => setEditingVendor({ ...editingVendor, contact_name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Contact Email</Label>
                <Input
                  id="edit-email"
                  value={editingVendor.contact_email || ""}
                  onChange={(e) => setEditingVendor({ ...editingVendor, contact_email: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-commission">Commission Rate (%)</Label>
                <Input
                  id="edit-commission"
                  type="number"
                  value={editingVendor.commission_rate}
                  onChange={(e) => setEditingVendor({ ...editingVendor, commission_rate: parseFloat(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-status">Status</Label>
                <select
                  id="edit-status"
                  value={editingVendor.status}
                  onChange={(e) => setEditingVendor({ ...editingVendor, status: e.target.value as any })}
                  className="w-full h-10 rounded-md border border-slate-200 dark:border-slate-800 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value="pending">Pending</option>
                  <option value="active">Active</option>
                  <option value="approved">Approved</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                <Button type="submit" loading={editLoading}>Save Changes</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
