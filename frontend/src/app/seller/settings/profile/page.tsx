"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { Save, Store, Mail, Phone, MapPin, Globe, Loader2, DollarSign, Truck } from "lucide-react";
import { useRouter } from "next/navigation";

export default function StoreProfilePage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    const [formData, setFormData] = useState({
        name: "",
        description: "",
        logo_url: "",
        contact_name: "",
        contact_email: "",
        contact_phone: "",
        address: "",
        min_order_value: 0,
        allow_pickup: false,
        allow_delivery: false
    });

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            console.debug("Fetching seller profile...");
            const response = await api.seller.getProfile();
            console.debug("Seller profile response:", response);
            if (response.success && response.data) {
                // Populate form with returned values (use explicit checks to avoid accidental falsy overrides)
                const initial = {
                    name: response.data.name ?? "",
                    description: response.data.description ?? "",
                    logo_url: response.data.logo_url ?? "",
                    contact_name: response.data.contact_name ?? "",
                    contact_email: response.data.contact_email ?? "",
                    contact_phone: response.data.contact_phone ?? "",
                    address: response.data.address ?? "",
                    min_order_value: typeof response.data.min_order_value === 'number' ? response.data.min_order_value : 0,
                    allow_pickup: !!response.data.allow_pickup,
                    allow_delivery: !!response.data.allow_delivery
                };

                // If contact info is missing on the vendor, fall back to current user's profile values
                const missingContact = (!initial.contact_name && !initial.contact_email && !initial.contact_phone);
                if (missingContact) {
                    try {
                        const userRes = await api.user.getProfile();
                        console.debug('User profile (for fallback):', userRes);
                        if (userRes.success && userRes.data) {
                            initial.contact_name = initial.contact_name || userRes.data.business_name || userRes.data.owner_name || '';
                            initial.contact_email = initial.contact_email || userRes.data.email || '';
                            initial.contact_phone = initial.contact_phone || userRes.data.phone || '';
                            // If address missing, try delivery address/user address
                            initial.address = initial.address || userRes.data.delivery_address || userRes.data.address || '';
                        }
                    } catch (err) {
                        console.warn('Failed to fetch user profile for contact fallback:', err);
                    }
                }

                setFormData(initial);
            } else {
                setMessage({ type: 'error', text: "Failed to load profile" });
                console.warn("Failed to load seller profile, API returned:", response);
            }
        } catch (error) {
            console.error("Error fetching profile:", error);
            setMessage({ type: 'error', text: "An error occurred while loading profile" });
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;

        if (type === 'checkbox') {
            const checked = (e.target as HTMLInputElement).checked;
            setFormData(prev => ({ ...prev, [name]: checked }));
        } else if (name === 'min_order_value') {
            setFormData(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);

        try {
            const response = await api.seller.updateProfile(formData);
            if (response.success) {
                setMessage({ type: 'success', text: "Profile updated successfully!" });
                setTimeout(() => setMessage(null), 3000);
            } else {
                setMessage({ type: 'error', text: response.error || "Failed to update profile" });
            }
        } catch (error) {
            console.error("Error updating profile:", error);
            setMessage({ type: 'error', text: "An error occurred while saving" });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Store Profile</h1>
                <p className="text-slate-500">Update your store information and public profile.</p>
            </div>

            {message && (
                <div className={`p-4 rounded-lg text-sm font-medium ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                    {message.text}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Info */}
                <div className="card p-6 space-y-4">
                    <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                        <Store className="h-4 w-4" />
                        Basic Information
                    </h3>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Store Name</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Logo URL</label>
                            <div className="relative">
                                <Globe className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                <input
                                    type="url"
                                    name="logo_url"
                                    value={formData.logo_url}
                                    onChange={handleChange}
                                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                                    placeholder="https://..."
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Description</label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows={3}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                        />
                    </div>
                </div>

                {/* Contact Info */}
                <div className="card p-6 space-y-4">
                    <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        Contact & Location
                    </h3>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Contact Name</label>
                            <input
                                type="text"
                                name="contact_name"
                                value={formData.contact_name}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">phone</label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                <input
                                    type="tel"
                                    name="contact_phone"
                                    value={formData.contact_phone}
                                    onChange={handleChange}
                                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                            <input
                                type="email"
                                name="contact_email"
                                value={formData.contact_email}
                                onChange={handleChange}
                                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Address</label>
                        <div className="relative">
                            <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                name="address"
                                value={formData.address}
                                onChange={handleChange}
                                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            />
                        </div>
                    </div>
                </div>

                {/* Operations */}
                <div className="card p-6 space-y-4">
                    <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                        <Truck className="h-4 w-4" />
                        Operations
                    </h3>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Minimum Order Value (£)</label>
                        <div className="relative max-w-[200px]">
                            <DollarSign className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                            <input
                                type="number"
                                name="min_order_value"
                                value={formData.min_order_value}
                                onChange={handleChange}
                                min="0"
                                step="0.01"
                                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            />
                        </div>
                    </div>

                    <div className="flex gap-8 pt-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                name="allow_delivery"
                                checked={formData.allow_delivery}
                                onChange={handleChange}
                                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                            <span className="text-sm font-medium text-slate-700">Allow Delivery</span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                name="allow_pickup"
                                checked={formData.allow_pickup}
                                onChange={handleChange}
                                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                            <span className="text-sm font-medium text-slate-700">Allow Pickup</span>
                        </label>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-3">
                    <Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button>
                    <Button type="submit" disabled={saving}>
                        {saving ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save className="mr-2 h-4 w-4" />
                                Save Changes
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </div>
    );
}
