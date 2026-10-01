"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, LayoutGrid, Edit2, Trash2, FolderTree } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { apiUrl } from "@/lib/api-url";

interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  parent_id?: number;
  parent_name?: string;
  image_url?: string;
  sort_order: number;
  product_count: number;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    parent_id: null as number | null,
    sort_order: 0,
  });

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const response = await fetch(apiUrl("/api/v1/admin/categories"), {
        credentials: "include",
      });
      if (response.ok) {
        const json = await response.json();
        setCategories(json.data || []);
      }
    } catch (err) {
      console.error("Failed to load categories", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingCategory(null);
    setFormData({ name: "", slug: "", description: "", parent_id: null, sort_order: 0 });
    setShowModal(true);
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      slug: category.slug,
      description: category.description,
      parent_id: category.parent_id || null,
      sort_order: category.sort_order,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const url = editingCategory
        ? apiUrl(`/api/v1/admin/categories/${editingCategory.id}`)
        : apiUrl("/api/v1/admin/categories");

      const response = await fetch(url, {
        method: editingCategory ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        toast.success(editingCategory ? "Category updated" : "Category created");
        setShowModal(false);
        loadCategories();
      } else {
        const error = await response.json();
        toast.error(error.message || "Failed to save category");
      }
    } catch (error) {
      console.error("Failed to save category:", error);
      toast.error("Failed to save category");
    }
  };

  const handleDelete = async (category: Category) => {
    if (category.product_count > 0) {
      toast.error(`Cannot delete category with ${category.product_count} products`);
      return;
    }

    if (!confirm(`Delete category "${category.name}"?`)) return;

    try {
      const response = await fetch(apiUrl(`/api/v1/admin/categories/${category.id}`), {
        method: "DELETE",
        credentials: "include",
      });

      if (response.ok) {
        toast.success("Category deleted");
        loadCategories();
      } else {
        const error = await response.json();
        toast.error(error.message || "Failed to delete category");
      }
    } catch (error) {
      console.error("Failed to delete category:", error);
      toast.error("Failed to delete category");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Categories</h1>
          <p className="text-slate-500 mt-1">Organize products into catalog categories.</p>
        </div>
        <Button onClick={handleCreate} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          New Category
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {categories.map((category) => (
            <div key={category.id} className="group bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-lg transition-all">
              <div className="h-40 bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                {category.image_url ? (
                  <img src={category.image_url} alt={category.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <LayoutGrid className="h-10 w-10" />
                  </div>
                )}
                <div className="absolute top-2 right-2 flex gap-2">
                  <button
                    onClick={() => handleEdit(category)}
                    className="p-1.5 bg-white/90 rounded-lg shadow-sm hover:bg-white text-emerald-600"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(category)}
                    className="p-1.5 bg-white/90 rounded-lg shadow-sm hover:bg-white text-red-600"
                    disabled={category.product_count > 0}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center gap-2 mb-1">
                  {category.parent_id && <FolderTree className="h-4 w-4 text-slate-400" />}
                  <h3 className="font-bold text-slate-900 dark:text-white">{category.name}</h3>
                </div>
                {category.parent_name && (
                  <p className="text-xs text-slate-500 mb-2">in {category.parent_name}</p>
                )}
                <p className="text-xs text-slate-500 line-clamp-2 min-h-[2.5em]">
                  {category.description || "No description provided."}
                </p>
                <div className="mt-4 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>{category.product_count || 0} Products</span>
                  <span className="text-emerald-600">Order: {category.sort_order}</span>
                </div>
              </div>
            </div>
          ))}
          {/* Add New Placeholder Card */}
          <button
            onClick={handleCreate}
            className="group border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center h-full min-h-[280px] hover:border-emerald-400 hover:bg-emerald-50/30 transition-all"
          >
            <div className="w-12 h-12 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center mb-3 group-hover:bg-emerald-100 transition-colors">
              <Plus className="h-6 w-6 text-slate-400 group-hover:text-emerald-600" />
            </div>
            <span className="font-bold text-slate-600 group-hover:text-emerald-700">Add Category</span>
          </button>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {editingCategory ? "Edit Category" : "New Category"}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Slug *</label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Parent Category</label>
                <select
                  value={formData.parent_id || ""}
                  onChange={(e) => setFormData({ ...formData, parent_id: e.target.value ? parseInt(e.target.value) : null })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">None (Top Level)</option>
                  {categories
                    .filter((c) => !editingCategory || c.id !== editingCategory.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Sort Order</label>
                <input
                  type="number"
                  value={formData.sort_order}
                  onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <Button type="submit" className="flex-1">
                  {editingCategory ? "Update" : "Create"}
                </Button>
                <Button type="button" onClick={() => setShowModal(false)} variant="outline" className="flex-1">
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
