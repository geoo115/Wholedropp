import { Skeleton } from "@/components/ui/skeleton"

export function ProductCardSkeleton() {
    return (
        <div className="group relative bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-premium border border-slate-100/60 dark:border-slate-800 flex flex-col h-full">
            {/* Image Skeleton - matches aspect-[4/3] */}
            <Skeleton className="aspect-[4/3] w-full animate-shimmer" />

            {/* Content Area - matches p-4 sm:p-5 */}
            <div className="p-4 sm:p-5 flex-1 flex flex-col space-y-3">
                {/* Vendor Badge */}
                <Skeleton className="h-3 w-1/3 rounded-full" />

                {/* Title - 2 lines */}
                <div className="space-y-2">
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-4/5" />
                </div>

                {/* Footer with border-t */}
                <div className="mt-auto pt-4 border-t border-slate-50 dark:border-slate-800 space-y-3">
                    {/* Price */}
                    <Skeleton className="h-6 w-1/3" />

                    {/* Button */}
                    <Skeleton className="h-10 w-full rounded-xl" />
                </div>
            </div>
        </div>
    )
}
