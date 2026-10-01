import { Skeleton } from "@/components/ui/skeleton"

export function DashboardSkeleton() {
    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-6 border rounded-xl space-y-2">
                    <div className="flex justify-between items-start">
                        <Skeleton className="h-4 w-[100px]" />
                        <Skeleton className="h-4 w-4" />
                    </div>
                    <Skeleton className="h-8 w-[120px]" />
                    <Skeleton className="h-3 w-[80px]" />
                </div>
            ))}
        </div>
    )
}
