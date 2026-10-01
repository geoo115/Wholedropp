"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Search, Filter, Eye, Download, Archive, ArrowLeft, RefreshCw, XCircle } from "lucide-react";
import { api, ShopOrder, User as Driver } from "@/lib/api";
import { formatGBP, cn } from "@/lib/utils";
import { toast } from "sonner";
import { useBulkSelection } from "@/hooks/use-bulk-selection";
import { BulkActionBar } from "@/components/admin/bulk-action-bar";
import { OrderStatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Car } from "lucide-react";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Assign Driver State
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [assignLoading, setAssignLoading] = useState(false);
  const [selectedOrderForAssign, setSelectedOrderForAssign] = useState<number | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState<string>("");

  useEffect(() => {
    loadData();
  }, []);

  const handleCancel = async (orderId: number) => {
    if (!confirm("Are you sure you want to cancel this order? This action cannot be undone.")) return;

    // Optimistic update or loading state could be added here
    try {
      const response = await api.admin.cancelOrder(orderId);
      if (response.success) {
        toast.success("Order cancelled successfully");
        loadData();
      } else {
        toast.error(response.error || "Failed to cancel order");
      }
    } catch (err) {
      console.error("Failed to cancel order", err);
      toast.error("Failed to cancel order");
    }
  };

  const handleAssignClick = (orderId: number) => {
    setSelectedOrderForAssign(orderId);
    setSelectedDriverId("");
    setIsAssignOpen(true);
  };

  const handleAssignSubmit = async () => {
    if (!selectedOrderForAssign || !selectedDriverId) return;
    setAssignLoading(true);
    try {
      const response = await api.admin.assignDriver(selectedOrderForAssign, parseInt(selectedDriverId));
      if (response.success) {
        toast.success("Driver assigned successfully");
        setIsAssignOpen(false);
        loadData();
      } else {
        toast.error(response.error || "Failed to assign driver");
      }
    } catch (err) {
      console.error("Failed to assign driver", err);
      toast.error("Failed to assign driver");
    } finally {
      setAssignLoading(false);
    }
  };

  const filteredOrders = Array.isArray(orders) ? orders.filter(order =>
    order.order_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.status.toLowerCase().includes(searchQuery.toLowerCase())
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
  } = useBulkSelection(filteredOrders);

  const handleExport = (idsToExport?: Set<number | string>) => {
    const ordersToExport = idsToExport && idsToExport.size > 0
      ? orders.filter(o => idsToExport.has(o.id))
      : orders;

    if (ordersToExport.length === 0) return;

    const headers = ["Order ID", "Date", "Status", "Total Amount", "Payment Method", "Delivery Method"];
    const csvContent = [
      headers.join(","),
      ...ordersToExport.map(order => [
        order.order_number,
        new Date(order.created_at).toLocaleDateString(),
        order.status,
        order.total_amount,
        order.payment_method,
        order.delivery_method
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `orders_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBulkArchive = () => {
    toast.info(`Archived ${selectedIds.size} orders (Simulation)`);
    clearSelection();
  };

  const getDriverName = (driverId: number | undefined) => {
    if (!driverId) return <span className="text-slate-400 italic">Unassigned</span>;
    const driver = drivers.find(d => d.id === driverId);
    return driver ? (
      <span className="font-medium text-slate-700 dark:text-slate-300">{driver.business_name}</span>
    ) : (
      <span className="text-slate-500 dark:text-slate-400">ID: {driverId}</span>
    );
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordersRes, driversRes] = await Promise.all([
        api.admin.getAllOrders(),
        api.admin.getDrivers(),
      ]);

      if (ordersRes.success && ordersRes.data) {
        const ordersData = Array.isArray(ordersRes.data)
          ? ordersRes.data
          // @ts-expect-error the API sometimes wraps the list as { data: [...] }
          : (Array.isArray(ordersRes.data?.data) ? ordersRes.data.data : []);
        setOrders(ordersData);
      } else {
        toast.error("Failed to load orders");
      }

      if (driversRes.success && driversRes.data) {
        setDrivers(driversRes.data);
      }
    } catch (err) {
      console.error("Error loading data:", err);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in relative pb-16">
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

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Orders Management</h1>
          <p className="text-slate-500 mt-1">Track and manage customer orders.</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport()}
            leftIcon={<Download className="h-4 w-4" />}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search orders..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search orders"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[600px] border border-slate-200 rounded-lg">
            <table className="w-full text-sm text-left relative">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold border-b border-slate-200 sticky top-0 z-10 shadow-sm text-xs uppercase tracking-wider">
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
                  <th className="px-3 py-2.5 bg-slate-50">Order Details</th>
                  <th className="px-3 py-2.5 bg-slate-50">Status</th>
                  <th className="px-3 py-2.5 bg-slate-50">Total Amount</th>
                  <th className="px-3 py-2.5 bg-slate-50">Driver</th>
                  <th className="px-3 py-2.5 text-right bg-slate-50">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className={`group hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors ${isSelected(order.id) ? 'bg-primary-50/50 hover:bg-primary-50/80' : ''}`}
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
                        checked={isSelected(order.id)}
                        onChange={() => toggleSelection(order.id)}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-900 text-sm">{order.order_number}</div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                        <span>{new Date(order.created_at).toLocaleDateString(undefined, {
                          year: 'numeric', month: 'short', day: 'numeric'
                        })}</span>
                        <span className="text-slate-300">•</span>
                        <span>{new Date(order.created_at).toLocaleTimeString(undefined, {
                          hour: '2-digit', minute: '2-digit'
                        })}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <OrderStatusBadge status={order.status as any} />
                    </td>
                    <td className="px-3 py-2.5 font-bold text-slate-900 tabular-nums">
                      {formatGBP(order.total_amount)}
                    </td>
                    <td className="px-3 py-2.5">
                      {getDriverName(order.assigned_driver_id)}
                    </td>
                    <td className="px-3 py-2.5 text-right flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-slate-500 hover:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        onClick={() => handleAssignClick(order.id)}
                        disabled={order.status === 'cancelled' || order.status === 'delivered'}
                        title="Assign Driver"
                      >
                        <Car className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                        onClick={() => handleCancel(order.id)}
                        disabled={order.status === 'cancelled' || order.status === 'delivered'}
                        title="Cancel Order"
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-md text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-indigo-300 hover:text-indigo-600 transition-all"
                      >
                        <Eye className="h-3 w-3" /> View
                      </Link>
                    </td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-12 text-center">
                      <div className="flex flex-col items-center justify-center text-slate-400">
                        <Search className="h-10 w-10 mb-2 opacity-20" />
                        <p className="text-sm font-medium">No orders found matching your search.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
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
            onClick: handleBulkArchive
          }
        ]}
      />

      <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Driver</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Select Driver</Label>
              <Select
                value={selectedDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
              >
                <option value="" disabled>Select a driver...</option>
                {drivers.map(driver => (
                  <option key={driver.id} value={driver.id}>
                    {driver.business_name || driver.name || driver.email}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAssignOpen(false)}>Cancel</Button>
            <Button onClick={handleAssignSubmit} loading={assignLoading} disabled={!selectedDriverId}>
              Assign Driver
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
