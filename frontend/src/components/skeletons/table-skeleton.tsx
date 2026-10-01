import { cn } from '@/lib/utils';

interface TableSkeletonProps {
    rows?: number;
    columns?: number;
    className?: string;
}

export function TableSkeleton({ rows = 5, columns = 6, className }: TableSkeletonProps) {
    return (
        <div className={cn("space-y-3", className)}>
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="flex gap-4 animate-pulse">
                    {Array.from({ length: columns }).map((_, j) => (
                        <div
                            key={j}
                            className="h-12 bg-slate-200 dark:bg-slate-800 rounded-lg animate-shimmer flex-1"
                            style={{ animationDelay: `${i * 50 + j * 20}ms` }}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
}
