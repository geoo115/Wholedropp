import { Skeleton } from "@/components/ui/skeleton";
import { ProductCardSkeleton } from "@/components/skeletons/product-card-skeleton";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export default function Loading() {
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <Navbar />

            <main className="flex-1">
                {/* Compact Hero Skeleton */}
                <section className="relative overflow-hidden bg-primary-900 h-[300px]">
                    <div className="container-width py-10 relative z-10 flex flex-col justify-center h-full">
                        <Skeleton className="h-10 w-1/3 mb-4 bg-primary-800" />
                        <Skeleton className="h-6 w-1/2 bg-primary-800" />
                    </div>
                </section>

                {/* Filters Bar Skeleton */}
                <div className="border-b border-slate-200 bg-white">
                    <div className="container-width py-3 flex gap-4">
                        <Skeleton className="h-8 w-24 rounded-full" />
                        <Skeleton className="h-8 w-24 rounded-full" />
                        <Skeleton className="h-8 w-24 rounded-full" />
                    </div>
                </div>

                <div className="container-width py-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {[...Array(8)].map((_, i) => (
                            <ProductCardSkeleton key={i} />
                        ))}
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
