"use client";

import { Zap, Users, Tag, Sparkles, Gift } from "lucide-react";

export type DealCategory = "all" | "flash" | "group" | "clearance" | "new" | "seasonal";

interface DealCategoriesProps {
    activeCategory: DealCategory;
    onCategoryChange: (category: DealCategory) => void;
    counts?: Record<DealCategory, number>;
}

const categories = [
    { id: "all" as DealCategory, name: "All Deals", icon: Sparkles, color: "text-primary-600 bg-primary-50" },
    { id: "flash" as DealCategory, name: "Flash Deals", icon: Zap, color: "text-amber-600 bg-amber-50" },
    { id: "group" as DealCategory, name: "Group Buys", icon: Users, color: "text-blue-600 bg-blue-50" },
    { id: "clearance" as DealCategory, name: "Clearance", icon: Tag, color: "text-red-600 bg-red-50" },
    { id: "new" as DealCategory, name: "New Arrivals", icon: Sparkles, color: "text-emerald-600 bg-emerald-50" },
    { id: "seasonal" as DealCategory, name: "Seasonal", icon: Gift, color: "text-purple-600 bg-purple-50" },
];

export function DealCategories({ activeCategory, onCategoryChange, counts }: DealCategoriesProps) {
    return (
        <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
                const isActive = activeCategory === cat.id;
                const Icon = cat.icon;
                const count = counts?.[cat.id];

                return (
                    <button
                        key={cat.id}
                        onClick={() => onCategoryChange(cat.id)}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all ${isActive
                                ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30'
                                : 'bg-white text-slate-600 border border-slate-200 hover:border-primary-300 hover:text-primary-600'
                            }`}
                    >
                        <div className={`p-1 rounded-lg ${isActive ? 'bg-white/20' : cat.color}`}>
                            <Icon className={`h-4 w-4 ${isActive ? 'text-white' : ''}`} />
                        </div>
                        <span>{cat.name}</span>
                        {count !== undefined && count > 0 && (
                            <span className={`text-xs px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/20' : 'bg-slate-100'
                                }`}>
                                {count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
