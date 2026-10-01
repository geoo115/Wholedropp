"use client";

import * as React from "react";
import { Check, Loader2, MapPin, Search } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";
import { Input, InputProps } from "@/components/ui/input";

// MapTiler Geocoding API types
interface Feature {
    id: string;
    text: string;
    place_name: string;
    place_type: string[];
    center: [number, number];
    address?: string;
    context?: {
        id: string;
        text: string;
    }[];
}

interface GeocodingResponse {
    features: Feature[];
}

export interface Address {
    line1: string;
    line2?: string;
    city: string;
    postcode: string;
    fullAddress: string;
}

interface AddressAutocompleteProps extends Omit<InputProps, "value" | "onChange" | "onSelect"> {
    value?: string;
    onChange?: (value: string) => void;
    onSelectAddress: (address: Address) => void;
    apiKey?: string;
}

export function AddressAutocomplete({
    value: controlledValue,
    onChange,
    onSelectAddress,
    className,
    apiKey: propApiKey,
    ...props
}: AddressAutocompleteProps) {
    const [inputValue, setInputValue] = React.useState(controlledValue || "");
    const [suggestions, setSuggestions] = React.useState<Feature[]>([]);
    const [isOpen, setIsOpen] = React.useState(false);
    const [isLoading, setIsLoading] = React.useState(false);

    const debouncedValue = useDebounce(inputValue, 500);
    const wrapperRef = React.useRef<HTMLDivElement>(null);

    // Sync with controlled value
    React.useEffect(() => {
        if (controlledValue !== undefined && controlledValue !== inputValue) {
            setInputValue(controlledValue);
        }
    }, [controlledValue]);

    // Click outside to close
    React.useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Fetch suggestions
    React.useEffect(() => {
        const fetchSuggestions = async () => {
            // Don't search if the current input matches exactly what we just selected (heuristic)
            // or if it's too short
            if (!debouncedValue || debouncedValue.length < 3) {
                setSuggestions([]);
                return;
            }

            // If just selected (simple check, could be improved)
            if (suggestions.some(s => s.place_name === debouncedValue)) {
                return;
            }

            setIsLoading(true);
            try {
                const key = propApiKey || process.env.NEXT_PUBLIC_MAPTILER_KEY;
                if (!key) {
                    console.warn("MapTiler key missing");
                    return;
                }

                const bbox = "-8.649,49.864,1.768,60.861"; // UK Bounding Box
                // Restrict to GB and prioritize proximity if we had user location, but for now just country
                const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(debouncedValue)}.json?key=${key}&country=gb&bbox=${bbox}&autocomplete=true&limit=5`;

                const res = await fetch(url);
                if (!res.ok) throw new Error("Failed to fetch address suggestions");

                const data: GeocodingResponse = await res.json();
                setSuggestions(data.features || []);
                if (data.features?.length > 0) setIsOpen(true);
            } catch (error) {
                console.error("Geocoding error:", error);
                setSuggestions([]);
            } finally {
                setIsLoading(false);
            }
        };

        if (isOpen || document.activeElement === wrapperRef.current?.querySelector('input')) {
            fetchSuggestions();
        }
    }, [debouncedValue]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleSelect = (feature: Feature) => {
        const address: Address = {
            line1: "",
            city: "",
            postcode: "",
            fullAddress: feature.place_name,
        };

        // Parse logic
        // MapTiler/Mapbox format: "123 Street Name, City, Postcode, Country" roughly
        // Context provides structured checks

        // 1. Postcode
        const postcodeCtx = feature.context?.find(c => c.id.startsWith("postal_code"));
        if (postcodeCtx) {
            address.postcode = postcodeCtx.text;
        }

        // 2. City
        const cityCtx = feature.context?.find(c => c.id.startsWith("place") || c.id.startsWith("city"));
        if (cityCtx) {
            address.city = cityCtx.text;
        } else {
            // Fallback: Try to find city in place_type or text
            if (feature.place_type.includes("place")) {
                address.city = feature.text;
            }
        }

        // 3. Line 1
        // Usually the 'text' + 'address' or just the first part of place_name
        // If it's a specific address (point/address type)
        if (feature.place_type.includes("address")) {
            const houseNumber = feature.address || "";
            address.line1 = `${houseNumber} ${feature.text}`.trim();
        } else {
            // Fallback or POI
            address.line1 = feature.text;
        }

        setInputValue(address.fullAddress);
        setSuggestions([]);
        setIsOpen(false);

        if (onChange) onChange(address.fullAddress);
        onSelectAddress(address);
    };

    return (
        <div className="relative w-full" ref={wrapperRef}>
            <Input
                {...props}
                value={inputValue}
                onChange={(e) => {
                    setInputValue(e.target.value);
                    if (onChange) onChange(e.target.value);
                    if (!isOpen) setIsOpen(true);
                }}
                rightIcon={isLoading ? <Loader2 className="h-4 w-4 animate-spin text-primary-500" /> : <Search className="h-4 w-4" />}
                onFocus={() => {
                    if (suggestions.length > 0) setIsOpen(true);
                }}
                autoComplete="off"
            />

            {isOpen && suggestions.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden animate-fade-in-up max-h-[300px] overflow-y-auto">
                    <div className="py-1">
                        {suggestions.map((feature) => (
                            <button
                                key={feature.id}
                                type="button"
                                onClick={() => handleSelect(feature)}
                                className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-start gap-3 group border-b border-slate-50 dark:border-slate-800 last:border-0"
                            >
                                <div className="mt-0.5 p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400 group-hover:bg-primary-50 dark:group-hover:bg-primary-900/30 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                                    <MapPin className="h-4 w-4" />
                                </div>
                                <div>
                                    <p className="font-medium text-slate-900 dark:text-white text-sm group-hover:text-primary-700 dark:group-hover:text-primary-400">
                                        {feature.text}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[280px]">
                                        {feature.place_name.replace(feature.text + ", ", "")}
                                    </p>
                                </div>
                            </button>
                        ))}
                    </div>
                    <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                        <span className="text-[10px] text-slate-400">Powered by MapTiler</span>
                    </div>
                </div>
            )}
        </div>
    );
}
