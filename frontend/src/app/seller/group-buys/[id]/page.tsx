"use client";

import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function GroupBuyDetailPage() {
    const params = useParams();
    const id = params?.id;

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link href="/seller/group-buys" className="text-slate-500 hover:text-slate-700">
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <h1 className="text-2xl font-bold text-slate-900">Manage Group Buy #{id}</h1>
            </div>

            <div className="p-12 border-2 border-dashed border-slate-200 rounded-xl text-center">
                <p className="text-slate-500">Group Buy Management Details coming soon.</p>
                <div className="mt-4">
                    <Link href="/seller/group-buys">
                        <Button variant="outline">Back to List</Button>
                    </Link>
                </div>
            </div>
        </div>
    );
}
