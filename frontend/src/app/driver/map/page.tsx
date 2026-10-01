"use client";

import dynamic from "next/dynamic";

// Dynamically import map component to avoid SSR issues
const DriverMapComponent = dynamic(
    () => import("@/components/driver/delivery-map"),
    {
        ssr: false,
        loading: () => (
            <div className="flex items-center justify-center" style={{ height: "600px" }}>
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
                    <p className="text-slate-600">Loading map...</p>
                </div>
            </div>
        )
    }
);

export default function DriverMapPage() {
    return <DriverMapComponent />;
}
