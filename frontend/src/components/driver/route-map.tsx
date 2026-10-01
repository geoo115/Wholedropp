"use client";

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default markers in Next.js
const iconUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const iconRetinaUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png';
const shadowUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
    iconUrl,
    iconRetinaUrl,
    shadowUrl,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

function MapController({ center }: { center: [number, number] }) {
    const map = useMap();
    useEffect(() => {
        map.flyTo(center, 13);
    }, [center, map]);
    return null;
}

interface RouteMapProps {
    destination?: string; // Address string (geocoding simulated for now)
    driverLocation?: { lat: number, lng: number };
}

export default function RouteMap({ destination, driverLocation }: RouteMapProps) {
    // Default to London if no location
    const defaultCenter: [number, number] = [51.505, -0.09];
    const [center, setCenter] = useState<[number, number]>(defaultCenter);

    // Simulating geocoding for now since we don't have a geocoder service set up
    // In a real app, we'd use the MapTiler Geocoding API here
    useEffect(() => {
        if (driverLocation) {
            setCenter([driverLocation.lat, driverLocation.lng]);
        }
    }, [driverLocation]);

    const apiKey = process.env.NEXT_PUBLIC_MAPTILER_KEY;

    if (!apiKey) {
        return <div className="h-[300px] w-full bg-slate-100 flex items-center justify-center text-slate-500">Map configuration missing</div>;
    }

    return (
        <div className="h-[300px] w-full rounded-lg overflow-hidden border border-slate-200 z-0 relative">
            <MapContainer
                center={center}
                zoom={13}
                style={{ height: "100%", width: "100%" }}
                scrollWheelZoom={false}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://www.maptiler.com/">MapTiler</a>'
                    url={`https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${apiKey}`}
                />

                {driverLocation && (
                    <Marker position={[driverLocation.lat, driverLocation.lng]}>
                        <Popup>
                            You are here
                        </Popup>
                    </Marker>
                )}

                <MapController center={center} />
            </MapContainer>
        </div>
    );
}
