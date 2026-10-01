"use client";

import { useState, useEffect, useCallback } from "react";
import Map, { Marker, NavigationControl, GeolocateControl } from "react-map-gl/maplibre";
import { MapPin, Navigation, Package, Truck } from "lucide-react";
import "maplibre-gl/dist/maplibre-gl.css";
import { api } from "@/lib/api";

interface DriverLocation {
    latitude: number;
    longitude: number;
}

interface Delivery {
    id: number;
    order_number: string;
    pickup_address: string;
    delivery_address: string;
    pickup_lat: number;
    pickup_lng: number;
    delivery_lat: number;
    delivery_lng: number;
    status: string;
}

export default function DriverMapComponent() {
    const [driverLocation, setDriverLocation] = useState<DriverLocation | null>(null);
    const [activeDeliveries, setActiveDeliveries] = useState<Delivery[]>([]);
    const [viewState, setViewState] = useState({
        longitude: -0.1276, // London default
        latitude: 51.5074,
        zoom: 12,
    });

    const [geoError, setGeoError] = useState<string | null>(null);

    // Get driver's current location
    useEffect(() => {
        if ("geolocation" in navigator) {
            const watchId = navigator.geolocation.watchPosition(
                (position) => {
                    // ... (existing success logic)
                    const newLocation = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                    };
                    setDriverLocation(newLocation);
                    setGeoError(null); // Clear error on success

                    // Update backend with location
                    updateLocationOnServer(newLocation);

                    // Center map on driver's location (only on first load)
                    if (!driverLocation) {
                        setViewState(prev => ({
                            ...prev,
                            longitude: newLocation.longitude,
                            latitude: newLocation.latitude,
                            zoom: 14,
                        }));
                    }
                },
                (error) => {
                    console.error("Geolocation error:", error);
                    let msg = "Location access denied.";
                    if (error.code === 1 && window.location.protocol === 'http:') {
                        msg = "GPS requires HTTPS. Location tracking disabled.";
                    } else if (error.message) {
                        msg = error.message;
                    }
                    setGeoError(msg);
                },
                {
                    enableHighAccuracy: true,
                    maximumAge: 10000,
                    timeout: 5000,
                }
            );

            return () => navigator.geolocation.clearWatch(watchId);
        } else {
            setGeoError("Geolocation not supported by this browser.");
        }
    }, []);

    // Fetch active deliveries
    useEffect(() => {
        fetchActiveDeliveries();
        const interval = setInterval(fetchActiveDeliveries, 30000); // Refresh every 30s
        return () => clearInterval(interval);
    }, []);

    const fetchActiveDeliveries = async () => {
        try {
            const result = await api.driver.getDeliveries({ status: 'ready,out_for_delivery' });

            if (result.success && Array.isArray(result.data)) {
                // Filter deliveries with valid coordinates
                const deliveriesWithCoords = result.data.filter(
                    (d: any) => d.delivery_latitude && d.delivery_longitude
                ).map((d: any) => ({
                    id: d.id,
                    order_number: d.order_number,
                    pickup_address: d.vendor?.address || "Pickup location",
                    delivery_address: d.delivery_address,
                    pickup_lat: d.vendor?.latitude || 51.5074,
                    pickup_lng: d.vendor?.longitude || -0.1276,
                    delivery_lat: d.delivery_latitude,
                    delivery_lng: d.delivery_longitude,
                    status: d.status,
                }));
                setActiveDeliveries(deliveriesWithCoords);
            }
        } catch (error) {
            console.error("Failed to fetch deliveries:", error);
        }
    };

    const updateLocationOnServer = useCallback(async (location: DriverLocation) => {
        try {
            await api.driver.updateLocation(location.latitude, location.longitude);
        } catch (error) {
            // Silent fail - location updates are not critical
            console.error("Failed to update location:", error);
        }
    }, []);

    const recenterOnDriver = () => {
        if (driverLocation) {
            setViewState({
                longitude: driverLocation.longitude,
                latitude: driverLocation.latitude,
                zoom: 15,
            });
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">Map & Navigation</h1>
                    <p className="text-sm text-slate-600">
                        {driverLocation ? "GPS enabled • Location tracking active" :
                            geoError ? <span className="text-red-600 font-medium">{geoError}</span> :
                                "Waiting for GPS..."}
                    </p>
                </div>
                {driverLocation && (
                    <button
                        onClick={recenterOnDriver}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                    >
                        <Navigation className="h-4 w-4" />
                        Center on Me
                    </button>
                )}
            </div>

            <div className="relative rounded-2xl overflow-hidden border-2 border-slate-200 shadow-lg" style={{ height: "600px" }}>
                <Map
                    {...viewState}
                    onMove={(evt: any) => setViewState(evt.viewState)}
                    mapStyle={`https://api.maptiler.com/maps/streets-v2/style.json?key=${process.env.NEXT_PUBLIC_MAPTILER_KEY}`}
                    style={{ width: "100%", height: "100%" }}
                >
                    {/* Driver's current location */}
                    {driverLocation && (
                        <Marker
                            longitude={driverLocation.longitude}
                            latitude={driverLocation.latitude}
                            anchor="center"
                        >
                            <div className="relative">
                                <div className="absolute inset-0 bg-emerald-500 rounded-full animate-ping opacity-75" style={{ width: "24px", height: "24px", marginTop: "-12px", marginLeft: "-12px" }} />
                                <div className="relative bg-emerald-600 rounded-full p-2 shadow-lg border-4 border-white">
                                    <Truck className="h-5 w-5 text-white" />
                                </div>
                            </div>
                        </Marker>
                    )}

                    {/* Active delivery markers */}
                    {activeDeliveries.map((delivery) => (
                        <div key={delivery.id}>
                            {/* Pickup marker */}
                            <Marker
                                longitude={delivery.pickup_lng}
                                latitude={delivery.pickup_lat}
                                anchor="bottom"
                            >
                                <div className="flex flex-col items-center">
                                    <div className="bg-blue-600 rounded-full p-2 shadow-lg border-2 border-white">
                                        <Package className="h-4 w-4 text-white" />
                                    </div>
                                    <div className="mt-1 bg-white px-2 py-0.5 rounded text-xs font-semibold shadow border">
                                        Pickup
                                    </div>
                                </div>
                            </Marker>

                            {/* Delivery marker */}
                            <Marker
                                longitude={delivery.delivery_lng}
                                latitude={delivery.delivery_lat}
                                anchor="bottom"
                            >
                                <div className="flex flex-col items-center">
                                    <div className="bg-rose-600 rounded-full p-2 shadow-lg border-2 border-white">
                                        <MapPin className="h-4 w-4 text-white" />
                                    </div>
                                    <div className="mt-1 bg-white px-2 py-0.5 rounded text-xs font-semibold shadow border">
                                        {delivery.order_number}
                                    </div>
                                </div>
                            </Marker>
                        </div>
                    ))}

                    {/* Map controls */}
                    <NavigationControl position="top-right" />
                    <GeolocateControl
                        position="top-right"
                        trackUserLocation
                    />
                </Map>

                {/* Legend */}
                <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-4 border">
                    <h3 className="font-semibold text-sm mb-2">Legend</h3>
                    <div className="space-y-2 text-xs">
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center">
                                <Truck className="h-3 w-3 text-white" />
                            </div>
                            <span>Your Location</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                                <Package className="h-3 w-3 text-white" />
                            </div>
                            <span>Pickup Point</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 bg-rose-600 rounded-full flex items-center justify-center">
                                <MapPin className="h-3 w-3 text-white" />
                            </div>
                            <span>Delivery Point</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Active deliveries list below map */}
            {activeDeliveries.length > 0 && (
                <div className="bg-white rounded-xl border p-4">
                    <h2 className="font-semibold mb-3">Active Deliveries ({activeDeliveries.length})</h2>
                    <div className="space-y-2">
                        {activeDeliveries.map((delivery) => (
                            <div key={delivery.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                                <div>
                                    <div className="font-semibold text-sm">#{delivery.order_number}</div>
                                    <div className="text-xs text-slate-600">{delivery.delivery_address}</div>
                                </div>
                                <div className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded">
                                    {delivery.status === "out_for_delivery" ? "In Progress" : "Ready"}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}