"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
// import { useDebounce } from "@/lib/hooks/use-useDebounce"; // Removed: logic implemented internally

interface SearchFilterProps {
    className?: string;
}

export function SearchFilter({ className }: SearchFilterProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [term, setTerm] = useState(searchParams.get("search") || "");
    // Simple internal debounce if hook not available, but let's assume valid hook or implement logic inside effect

    useEffect(() => {
        setTerm(searchParams.get("search") || "");
    }, [searchParams]);

    const handleSearch = (value: string) => {
        setTerm(value);

        // Debounce logic
        const timeoutId = setTimeout(() => {
            const params = new URLSearchParams(searchParams);
            if (value) {
                params.set("search", value);
            } else {
                params.delete("search");
            }
            // Reset page when searching
            params.delete("page");

            router.replace(`${pathname}?${params.toString()}`);
        }, 300); // 300ms debounce

        return () => clearTimeout(timeoutId);
    };

    return (
        <div className={`relative ${className || ''}`}>
            <Input
                placeholder="Search products..."
                value={term}
                onChange={(e) => handleSearch(e.target.value)}
                leftIcon={<Search className="h-5 w-5" />}
                className="w-full"
            />
        </div>
    );
}
