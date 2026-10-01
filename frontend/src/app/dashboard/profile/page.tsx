"use client";

import { useState, useEffect } from "react";
import { User, Mail, Phone, Building2, Camera, Save, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/auth-context";
// import { CreditService } from "@/services/credit.service";
import { formatGBP } from "@/lib/utils";
import { api } from "@/lib/api";

export default function ProfilePage() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [credit, setCredit] = useState<any>(null);

    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        company: "",
        role: "",
        bio: "",
    });

    useEffect(() => {
        // Fetch fresh profile data
        const fetchProfile = async () => {
            try {
                const response = await api.user.getProfile();
                if (response.success && response.data) {
                    const u = response.data;
                    const displayName = u.name || u.owner_name || u.business_name || "";
                    const nameParts = displayName.split(" ");

                    setFormData(prev => ({
                        ...prev,
                        firstName: nameParts[0] || "",
                        lastName: nameParts.slice(1).join(" ") || "",
                        email: u.email || "",
                        phone: u.phone || "",
                        company: u.company_name || u.business_name || "",
                        role: (u.role === "seller" || (u.role as string) === "vendor") ? "Seller" : "Buyer",
                    }));
                }
            } catch (err) {
                console.error("Failed to fetch profile:", err);
            }
        };

        if (user) {
            // Initial fill from context to avoid layout shift
            const displayName = user.name || user.owner_name || user.business_name || "";
            const nameParts = displayName.split(" ");
            setFormData(prev => ({
                ...prev,
                firstName: nameParts[0] || "",
                lastName: nameParts.slice(1).join(" ") || "",
                email: user.email || "",
                phone: user.phone || "",
                company: user.company_name || user.business_name || "",
                role: (user.role === "seller" || (user.role as string) === "vendor") ? "Seller" : "Buyer",
            }));

            // Then fetch fresh data
            fetchProfile();
        }
    }, [user]);

    useEffect(() => {
        // Fetch credit info
        const fetchCredit = async () => {
            try {
                const response = await api.getCreditSummary();
                if (response.success && response.data) {
                    setCredit(response.data);
                }
            } catch (err) {
                console.error("Failed to fetch credit:", err);
            }
        };
        fetchCredit();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setSaveSuccess(false);
        setError(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setSaveSuccess(false);

        try {
            const data = await api.user.updateProfile({
                name: `${formData.firstName} ${formData.lastName}`.trim(),
                phone: formData.phone,
                business_name: formData.company,
                // Add explicit role if needed, though backend usually ignores it from client
            });

            // If we get here, it succeeded (ApiClient throws on error)
            setSaveSuccess(true);




            /*
            const response = await fetch("/api/v1/auth/profile", {
                // ... (old fetch code)
            });
            */
            // End of comment


            setSaveSuccess(true);
        } catch (err: any) {
            setError(err.message || "Failed to save profile");
        } finally {
            setLoading(false);
        }
    };

    const memberSince = user?.created_at
        ? new Date(user.created_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" })
        : "N/A";

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Profile</h1>
                <p className="text-slate-500 dark:text-slate-400">Manage your personal information and preferences.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
                {/* Left Column - Avatar Card */}
                <div className="md:col-span-1 space-y-6">
                    <div className="card p-6 text-center">
                        <div className="relative w-32 h-32 mx-auto mb-4 group">
                            <div className="w-full h-full rounded-full overflow-hidden border-4 border-white shadow-lg bg-slate-100 dark:bg-slate-800 relative">
                                <div className="absolute inset-0 bg-primary-100 flex items-center justify-center text-4xl font-bold text-primary-600">
                                    {formData.firstName?.[0]}{formData.lastName?.[0]}
                                </div>
                            </div>
                            <button className="absolute bottom-0 right-0 p-2 bg-white dark:bg-slate-900 rounded-full shadow-md border border-slate-100 dark:border-slate-800 text-slate-600 hover:text-primary-600 transition-colors">
                                <Camera className="h-4 w-4" />
                            </button>
                        </div>

                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{formData.firstName} {formData.lastName}</h2>
                        <p className="text-sm text-slate-500 mb-4">{formData.role}</p>

                        <div className="flex flex-wrap gap-2 justify-center">
                            <Badge variant="primary" size="sm">{formData.role} Account</Badge>
                            {user?.verification_status === "verified" && (
                                <Badge variant="success" size="sm">Verified</Badge>
                            )}
                        </div>
                    </div>

                    <div className="card p-6">
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-slate-400" />
                            Company Details
                        </h3>
                        <div className="space-y-3">
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider">Company Name</p>
                                <p className="font-medium text-slate-900 dark:text-white">{formData.company || "Not set"}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider">Credit Limit</p>
                                <p className="font-medium text-emerald-600">
                                    {credit?.credit_limit ? formatGBP(credit.credit_limit) : "Not available"}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider">Credit Status</p>
                                <p className={`font-medium ${credit?.credit_status === "approved" ? "text-emerald-600" : "text-slate-600 dark:text-slate-400"}`}>
                                    {credit?.credit_status ? credit.credit_status.charAt(0).toUpperCase() + credit.credit_status.slice(1) : "N/A"}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider">Member Since</p>
                                <p className="font-medium text-slate-900 dark:text-white">{memberSince}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column - Edit Form */}
                <div className="md:col-span-2">
                    <div className="card p-6 sm:p-8">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Personal Information</h3>

                        {saveSuccess && (
                            <div className="mb-6 p-4 bg-accent-50 dark:bg-accent-900/20 border border-accent-200 dark:border-accent-900 rounded-xl flex items-center gap-3">
                                <CheckCircle className="h-5 w-5 text-accent-600 dark:text-accent-400" />
                                <span className="text-sm text-accent-700 dark:text-accent-300">Profile saved successfully!</span>
                            </div>
                        )}

                        {error && (
                            <div className="mb-6 p-4 bg-danger-50 dark:bg-danger-900/20 border border-danger-200 dark:border-danger-900 rounded-xl flex items-center gap-3">
                                <AlertCircle className="h-5 w-5 text-danger-600 dark:text-danger-400" />
                                <span className="text-sm text-danger-700 dark:text-danger-300">{error}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid sm:grid-cols-2 gap-5">
                                <Input
                                    label="First Name"
                                    name="firstName"
                                    value={formData.firstName}
                                    onChange={handleChange}
                                    leftIcon={<User className="h-4 w-4" />}
                                />
                                <Input
                                    label="Last Name"
                                    name="lastName"
                                    value={formData.lastName}
                                    onChange={handleChange}
                                    leftIcon={<User className="h-4 w-4" />}
                                />
                            </div>

                            <div className="grid sm:grid-cols-2 gap-5">
                                <Input
                                    label="Email Address"
                                    name="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    leftIcon={<Mail className="h-4 w-4" />}
                                    disabled
                                />
                                <Input
                                    label="Phone Number"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    leftIcon={<Phone className="h-4 w-4" />}
                                />
                            </div>

                            <Input
                                label="Business Name"
                                name="company"
                                value={formData.company}
                                onChange={handleChange}
                                leftIcon={<Building2 className="h-4 w-4" />}
                            />

                            <div className="space-y-1.5 w-full">
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Bio</label>
                                <textarea
                                    name="bio"
                                    rows={4}
                                    className="flex w-full rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-sm transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/10 placeholder:text-slate-400 resize-none dark:text-white"
                                    value={formData.bio}
                                    onChange={handleChange}
                                    placeholder="Tell us a bit about yourself or your business..."
                                />
                                <p className="text-xs text-slate-500 dark:text-slate-400">Brief description for your profile.</p>
                            </div>

                            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
                                <Button type="button" variant="ghost">Cancel</Button>
                                <Button type="submit" loading={loading} shine>
                                    <Save className="h-4 w-4 mr-2" />
                                    Save Changes
                                </Button>
                            </div>
                        </form>
                    </div>

                    <div className="card p-6 sm:p-8 mt-6 border-danger-100 dark:border-danger-900/30">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Danger Zone</h3>
                        <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">Permanently delete your account and all of your content.</p>

                        <Button variant="outline" className="border-danger-200 dark:border-danger-900 text-danger-600 dark:text-danger-400 hover:bg-danger-50 dark:hover:bg-danger-900/20">
                            Delete Account
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
