"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { UserPlus, Mail, Truck, Shield } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function CreateUserPage() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    business_name: "",
    phone: "",
    role: "driver"
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await api.registerWithEmail(formData as any);
      
      if (res.success) {
        setSuccess(`User ${formData.email} created successfully as ${formData.role}.`);
        setFormData({ ...formData, email: "", password: "", business_name: "", phone: "" });
      } else {
        setError(res.error || "Failed to create user.");
      }
    } catch (err) {
      setError("An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold font-display text-slate-900">Add New User</h1>
        <p className="text-slate-500">Create accounts for drivers, staff, or internal admins.</p>
      </div>

      <div className="card p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Role</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: "driver", label: "Driver", icon: Truck },
                { id: "admin", label: "Admin", icon: Shield },
                { id: "buyer", label: "Buyer", icon: UserPlus }
              ].map((roleItem) => (
                <button
                  key={roleItem.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, role: roleItem.id })}
                  className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all duration-200 ${
                    formData.role === roleItem.id 
                      ? "border-primary-600 bg-primary-50 text-primary-700 shadow-sm" 
                      : "border-slate-200 hover:border-slate-300 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <roleItem.icon className="h-6 w-6 mb-2" />
                  <span className="text-xs font-bold uppercase tracking-wider">{roleItem.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="driver@company.com"
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
              leftIcon={<Mail className="h-4 w-4" />}
              required
            />
            <Input
              label="Phone Number"
              type="tel"
              placeholder="+44 7123 123456"
              value={formData.phone}
              onChange={e => setFormData({ ...formData, phone: e.target.value })}
              required
            />
          </div>

          <Input
            label="Full Name / Business Name"
            placeholder="John Doe"
            value={formData.business_name}
            onChange={e => setFormData({ ...formData, business_name: e.target.value })}
            required
          />

          <Input
            label="Temporary Password"
            type="password"
            placeholder="••••••••"
            value={formData.password}
            onChange={e => setFormData({ ...formData, password: e.target.value })}
            required
          />

          {error && (
            <div className="p-4 bg-danger-50 text-danger-700 text-sm rounded-xl font-medium border border-danger-100">
              {error}
            </div>
          )}
          {success && (
            <div className="p-4 bg-success-50 text-success-700 text-sm rounded-xl font-medium border border-success-100">
              {success}
            </div>
          )}

          <div className="pt-2">
            <Button
              type="submit"
              loading={loading}
              className="w-full"
              size="lg"
            >
              Create Account
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
