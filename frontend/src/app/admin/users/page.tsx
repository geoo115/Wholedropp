"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  Users,
  ShieldCheck,
  AlertTriangle,
  Search,
  Filter,
  MoreVertical,
  Mail,
  Phone,
  Store,
  CheckCircle2,
  XCircle,
  Loader2,
  Download,
  Trash2,
  Lock,
  Unlock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, User } from "@/lib/api";
import { useBulkSelection } from "@/hooks/use-bulk-selection";
import { BulkActionBar } from "@/components/admin/bulk-action-bar";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all"); // all, verified, pending

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await api.admin.getUsers();
      if (response.success && response.data) {
        setUsers(response.data);
      }
    } catch (err) {
      console.error("Failed to load users", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = (Array.isArray(users) ? users : []).filter(user => {
    const name = (user.owner_name || user.business_name || "").toLowerCase();
    const email = (user.email || "").toLowerCase();
    const query = searchQuery.toLowerCase();

    const matchesSearch = name.includes(query) || email.includes(query);

    if (filterType === "verified") return matchesSearch && user.verification_status === "verified";
    if (filterType === "pending") return matchesSearch && user.verification_status === "pending";

    return matchesSearch;
  });

  // Bulk Selection Hook
  const {
    selectedIds,
    toggleSelection,
    toggleAll,
    clearSelection,
    isSelected,
    allSelected,
    someSelected
  } = useBulkSelection(filteredUsers);

  const handleBulkDelete = () => {
    if (!confirm(`Are you sure you want to delete ${selectedIds.size} users?`)) return;
    toast.info(`Deleted ${selectedIds.size} users (Simulation)`);
    clearSelection();
  };

  const handleBulkExport = () => {
    if (selectedIds.size === 0) return;
    const usersToExport = Array.isArray(users) ? users.filter(u => selectedIds.has(u.id)) : [];

    const headers = ["ID", "Name", "Business", "Email", "Phone", "Status", "Role", "Joined"];
    const csvContent = [
      headers.join(","),
      ...usersToExport.map(u => [
        u.id,
        `"${u.owner_name}"`,
        `"${u.business_name}"`,
        u.email,
        u.phone,
        u.verification_status,
        u.role,
        new Date(u.created_at).toISOString().split('T')[0]
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `users_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleVerify = async (user: User) => {
    try {
      toast.info(`Verifying ${user.owner_name}...`);
      await api.admin.updateUserStatus(user.id, 'verified');
      toast.success(`Verified user ${user.owner_name}`);
      loadUsers();
    } catch (err) {
      toast.error('Failed to verify user');
    }
  };

  const handleImpersonate = (user: User) => {
    toast.info(`Simulating logic as ${user.owner_name}`);
    // window.location.href = `/dashboard?impersonate=${user.id}`;
  };

  const handleDelete = (user: User) => {
    if (confirm(`Delete ${user.owner_name}?`)) {
      toast.error(`Deleted user ${user.id}`);
      // api.admin.deleteUser(user.id);
      loadUsers();
    }
  };

  const stats = {
    total: Array.isArray(users) ? users.length : 0,
    verified: Array.isArray(users) ? users.filter(u => u.verification_status === "verified").length : 0,
    pending: Array.isArray(users) ? users.filter(u => u.verification_status === "pending").length : 0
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
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Users & Vendors</h1>
          <p className="text-slate-500 mt-1">
            Manage registered shop owners, vendors, and administrators.
          </p>
        </div>
        <Link href="/admin/users/create">
          <Button variant="primary">
            + Add User
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 p-5 border-l-4 border-l-blue-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Users</span>
            <Users className="h-5 w-5 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 p-5 border-l-4 border-l-green-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Verified</span>
            <ShieldCheck className="h-5 w-5 text-green-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.verified}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 p-5 border-l-4 border-l-yellow-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Pending</span>
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.pending}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex-1 relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email, or shop..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={() => setFilterType("all")}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${filterType === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 hover:bg-slate-200'}`}
            >
              All
            </button>
            <button
              onClick={() => setFilterType("verified")}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${filterType === 'verified' ? 'bg-green-600 text-white' : 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30'}`}
            >
              Verified
            </button>
            <button
              onClick={() => setFilterType("pending")}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${filterType === 'pending' ? 'bg-yellow-500 text-white' : 'bg-yellow-700 dark:bg-yellow-900/20 text-yellow-50 dark:text-yellow-400 hover:bg-yellow-600 dark:hover:bg-yellow-900/30'}`}
            >
              Pending
            </button>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        {filteredUsers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="w-[40px] px-4 py-3 bg-slate-50">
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
                  <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">User Profile</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Contact</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Verification</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Joined</th>
                  <th className="text-right py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${isSelected(user.id) ? 'bg-primary-50/50 hover:bg-primary-50/80' : ''}`}
                  >
                    <td className="px-4 py-4">
                      <input
                        type="checkbox"
                        className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
                        checked={isSelected(user.id)}
                        onChange={() => toggleSelection(user.id)}
                      />
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${user.role === 'admin' ? 'bg-primary-100 text-primary-700' : 'bg-slate-200 text-slate-600'
                          }`}>
                          {(user.owner_name || user.business_name || "U")[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{user.business_name || "Personal Account"}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{user.owner_name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                          <Mail className="h-3.5 w-3.5" /> {user.email}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                          <Phone className="h-3.5 w-3.5" /> {user.phone}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${user.role === 'admin' ? 'bg-primary-100 text-primary-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-600'
                        }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      {user.verification_status === "verified" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-xs font-bold">
                          <ShieldCheck className="h-3.5 w-3.5" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-yellow-100 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 text-xs font-bold">
                          <AlertTriangle className="h-3.5 w-3.5" /> {user.verification_status}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-sm text-slate-500 dark:text-slate-400">
                      {format(new Date(user.created_at), "MMM d, yyyy")}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:bg-slate-800 rounded-lg">
                            <MoreVertical className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <Link href={`/admin/users/${user.id}`} passHref>
                            <DropdownMenuItem>Edit User</DropdownMenuItem>
                          </Link>
                          <DropdownMenuItem onClick={() => toast.info("View user orders")}>View Orders</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleImpersonate(user)} className="text-amber-600">
                            <Unlock className="h-4 w-4 mr-2" /> Login As User
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {user.verification_status !== 'verified' && (
                            <DropdownMenuItem onClick={() => handleVerify(user)} className="text-green-600">
                              <ShieldCheck className="h-4 w-4 mr-2" /> Verify Account
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => handleDelete(user)} className="text-red-600">
                            <Trash2 className="h-4 w-4 mr-2" /> Delete Account
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <Users className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-900 font-medium">No users found</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Try adjusting filters</p>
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
            onClick: handleBulkExport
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