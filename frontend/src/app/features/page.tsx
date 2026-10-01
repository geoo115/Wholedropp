"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ComingSoon } from "@/components/ui/empty-state";

export default function Page() {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
            <Navbar />
            <main className="flex-1 container-width py-12 flex items-center justify-center">
                <ComingSoon className="max-w-md mx-auto" />
            </main>
            <Footer />
        </div>
    );
}
