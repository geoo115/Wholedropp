/**
 * Driver Location Tracking Page
 * 
 * Real-time location tracking and delivery route display
 */

"use client";

import { useState, useEffect } from "react";
import { MapPin, Navigation, Clock, TrendingUp, Activity } from "lucide-react";
import { PremiumStatCard, PremiumDataCard } from "@/components/dashboard/premium";
import { Button } from "@/components/ui/button";

interface Location {
    latitude: number;
    longitude: number;
    timestamp: string;
}

export const dynamic = 'force-dynamic';

export default function DriverLocationPage() {
    const [tracking, setTracking] = useState(false);
    const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
    const [locationHistory, setLocationHistory] = useState<Location[]>([]);
    const [supported, setSupported] = useState<boolean | null>(null);

    useEffect(() => {
        setSupported("geolocation" in navigator);
    }, []);

    useEffect(() => {
        // Only run on client side
        if (typeof window === 'undefined') return;

        if (tracking && "geolocation" in navigator) {
            const watchId = navigator.geolocation.watchPosition(
                (position) => {
                    const newLocation: Location = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                        timestamp: new Date().toISOString(),
                    };
                    setCurrentLocation(newLocation);
                    setLocationHistory((prev) => [...prev.slice(-99), newLocation]);
                },
                (error) => {
                    console.error("Location error:", error);
                },
                {
                    enableHighAccuracy: true,
                    maximumAge: 0,
                    timeout: 5000,
                }
            );

            return () => navigator.geolocation.clearWatch(watchId);
        }
    }, [tracking]);

    const toggleTracking = () => {
        setTracking(!tracking);
    };

    const formatCoordinate = (coord: number) => coord.toFixed(6);

    return (
        <div className="space-y-6 pb-10">
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">Location Tracking</h1>
                <p className="text-slate-500 mt-2 text-lg">Real-time GPS tracking for deliveries</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatCard
                    title="Tracking Status"
                    value={tracking ? 1 : 0}
                    icon={Activity}
                    iconColor={tracking ? "text-emerald-600" : "text-slate-400"}
                    variant={tracking ? "gradient" : "default"}
                    trendLabel={tracking ? "Active" : "Inactive"}
                />
                <PremiumStatCard
                    title="Distance Today"
                    value={45.2}
                    icon={Navigation}
                    iconColor="text-blue-600"
                    trendLabel="miles"
                />
                <PremiumStatCard
                    title="Locations Logged"
                    value={locationHistory.length}
                    icon={MapPin}
                    iconColor="text-purple-600"
                />
                <PremiumStatCard
                    title="Accuracy"
                    value={tracking ? 95 : 0}
                    icon={TrendingUp}
                    iconColor="text-amber-600"
                    trendLabel={tracking ? "High" : "N/A"}
                />
            </div>

            {/* Control Panel */}
            <PremiumDataCard title="Location Control" icon={MapPin}>
                <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                        <div>
                            <p className="font-semibold text-slate-900">GPS Tracking</p>
                            <p className="text-sm text-slate-600">
                                {tracking ? "Currently sharing location" : "Location tracking disabled"}
                            </p>
                        </div>
                        <Button
                            onClick={toggleTracking}
                            className={tracking ? "border-red-500 text-red-600 hover:bg-red-50" : ""}
                        >
                            {tracking ? "Stop Tracking" : "Start Tracking"}
                        </Button>
                    </div>

                    {currentLocation && (
                        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                            <p className="text-sm font-semibold text-emerald-900 mb-2">Current Location:</p>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                    <span className="text-emerald-700">Latitude:</span>
                                    <p className="font-mono text-emerald-900">{formatCoordinate(currentLocation.latitude)}</p>
                                </div>
                                <div>
                                    <span className="text-emerald-700">Longitude:</span>
                                    <p className="font-mono text-emerald-900">{formatCoordinate(currentLocation.longitude)}</p>
                                </div>
                            </div>
                            <p className="text-xs text-emerald-600 mt-2">
                                Last updated: {new Date(currentLocation.timestamp).toLocaleTimeString()}
                            </p>
                        </div>
                    )}

                    {supported === false && (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                            <p className="text-sm text-red-900">
                                Geolocation is not supported by your browser
                            </p>
                        </div>
                    )}
                </div>
            </PremiumDataCard>

            {/* Map Placeholder */}
            <PremiumDataCard title="Route Map" subtitle="Real-time delivery route" icon={Navigation}>
                <div className="aspect-video bg-gradient-to-br from-slate-100 to-slate-200 rounded-xl flex items-center justify-center">
                    <div className="text-center p-8">
                        <MapPin className="h-16 w-16 text-slate-400 mx-auto mb-4" />
                        <p className="text-lg font-semibold text-slate-600 mb-2">Interactive Map</p>
                        <p className="text-sm text-slate-500">
                            {tracking
                                ? "Tracking your location in real-time"
                                : "Start tracking to see your route on the map"}
                        </p>
                        {locationHistory.length > 0 && (
                            <p className="text-xs text-slate-400 mt-2">
                                {locationHistory.length} location points recorded
                            </p>
                        )}
                    </div>
                </div>
            </PremiumDataCard>

            {/* Privacy Notice */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                <p className="text-sm font-semibold text-blue-900 mb-1">🔒 Privacy Notice</p>
                <p className="text-xs text-blue-800">
                    Location data is used only during active deliveries and is shared with customers to track
                    their orders. You can disable tracking at any time.
                </p>
            </div>
        </div>
    );
}
