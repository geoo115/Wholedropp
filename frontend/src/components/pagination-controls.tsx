"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationControlsProps {
    totalPages: number;
    currentPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

export function PaginationControls({
    totalPages,
    currentPage,
    hasNextPage,
    hasPrevPage,
}: PaginationControlsProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const handlePageChange = (page: number) => {
        const params = new URLSearchParams(searchParams);
        params.set("page", page.toString());
        router.push(`${pathname}?${params.toString()}`);
    };

    return (
        <div className="mt-12 flex justify-center">
            <div className="flex gap-2">
                <Button
                    variant="outline"
                    disabled={!hasPrevPage}
                    onClick={() => handlePageChange(currentPage - 1)}
                    leftIcon={<ChevronLeft className="h-4 w-4" />}
                >
                    Previous
                </Button>

                {/* Simple pagination: show current, prev, next. 
            For production, we might want a comprehensive range builder. 
        */}
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(page => Math.abs(page - currentPage) <= 1 || page === 1 || page === totalPages)
                    .map((page, index, array) => {
                        // Add ellipsis logic if needed, simplifed for now
                        const isGap = index > 0 && page - array[index - 1] > 1;

                        return (
                            <div key={page} className="flex">
                                {isGap && <span className="px-2 self-center text-slate-400">...</span>}
                                <Button
                                    variant={currentPage === page ? "secondary" : "ghost"}
                                    className={currentPage === page ? "bg-primary-50 text-primary-600 border-primary-200" : ""}
                                    onClick={() => handlePageChange(page)}
                                >
                                    {page}
                                </Button>
                            </div>
                        );
                    })
                }

                <Button
                    variant="outline"
                    disabled={!hasNextPage}
                    onClick={() => handlePageChange(currentPage + 1)}
                    rightIcon={<ChevronRight className="h-4 w-4" />}
                >
                    Next
                </Button>
            </div>
        </div>
    );
}
