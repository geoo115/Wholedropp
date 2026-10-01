"use client";

import { completeRegistration } from "@/lib/actions";
import Link from "next/link";
import { ShoppingCart, ArrowLeft, Building } from "lucide-react";
import { useState } from "react";

export default function CompleteRegistrationPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const result = await completeRegistration(formData);

    if (!result.success) {
      setError(result.error || "Failed to complete registration");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16">
            <Link href="/" className="text-gray-500 hover:text-gray-700 mr-4">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-6 w-6 text-primary-600" />
              <span className="text-lg font-bold text-gray-900">BuyingGroup</span>
            </div>
          </div>
        </div>
      </header>

      {/* Registration Form */}
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="card w-full max-w-md p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building className="h-8 w-8 text-primary-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              Complete Your Profile
            </h1>
            <p className="text-gray-600 mt-2">
              Tell us about your business to start ordering
            </p>
          </div>

          {error && (
            <div className="bg-danger-50 text-danger-600 px-4 py-3 rounded-lg mb-6 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label htmlFor="business_name" className="block text-sm font-medium text-gray-700 mb-2">
                  Business Name *
                </label>
                <input
                  type="text"
                  id="business_name"
                  name="business_name"
                  placeholder="Your Shop Ltd"
                  className="input"
                  required
                />
              </div>

              <div>
                <label htmlFor="owner_name" className="block text-sm font-medium text-gray-700 mb-2">
                  Your Name
                </label>
                <input
                  type="text"
                  id="owner_name"
                  name="owner_name"
                  placeholder="John Smith"
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="john@yourshop.com"
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-2">
                  Delivery Address
                </label>
                <textarea
                  id="address"
                  name="address"
                  placeholder="123 High Street, London, E1 1AA"
                  rows={3}
                  className="input"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 mt-6"
            >
              {loading ? "Saving..." : "Complete Registration"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
