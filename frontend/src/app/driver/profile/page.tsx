"use client";

import { User, Truck, MapPin, Clock } from "lucide-react";
import Link from "next/link";

export default function DriverProfilePage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">My Profile</h1>
                <p className="text-slate-500 mt-2">Manage your driver profile and vehicle information</p>
            </div>

            <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl border-2 border-dashed border-slate-300 p-12 text-center">
                <div className="max-w-md mx-auto">
                    <div className="w-20 h-20 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-6">
                        <User className="h-10 w-10 text-slate-600" />
                    </div>

                    <h2 className="text-2xl font-bold text-slate-900 mb-3">Driver Profile Coming Soon</h2>
                    <p className="text-slate-600 mb-6">
                        Add vehicle details, set your availability, and manage your service areas.
                    </p>

                    <Link
                        href="/settings"
                        className="inline-flex items-center justify-center gap-2 bg-slate-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-slate-700 transition-colors"
                    >
                        Go to Account Settings
                    </Link>
                </div>
            </div>
        </div>
    );
}
