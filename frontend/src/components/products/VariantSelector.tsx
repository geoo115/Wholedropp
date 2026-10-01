import { Variant } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { formatGBP } from "@/lib/utils";

interface VariantSelectorProps {
    variants: Variant[];
    selectedVariant: Variant | null;
    onSelect: (variant: Variant) => void;
    className?: string;
}

export function VariantSelector({ variants, selectedVariant, onSelect, className }: VariantSelectorProps) {
    if (!variants || variants.length === 0) return null;

    // Assuming simplistic "Option" selection for now.
    // If attributes are complex JSON (e.g. {size: "M", color: "Red"}), 
    // we would need to parse them and create multiple selectors.
    // For MVP, we'll list variants as buttons.

    return (
        <div className={cn("space-y-3", className)}>
            <Label className="text-sm font-medium text-slate-900 dark:text-slate-200">
                Select Option
            </Label>
            <div className="flex flex-wrap gap-2">
                {variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    const isOutOfStock = variant.stock_qty <= 0;

                    return (
                        <button
                            key={variant.id}
                            onClick={() => !isOutOfStock && onSelect(variant)}
                            disabled={isOutOfStock}
                            className={cn(
                                "px-4 py-2 text-sm font-medium rounded-lg border-2 transition-all",
                                isSelected
                                    ? "border-primary-600 bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:border-primary-500 dark:text-primary-300"
                                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600",
                                isOutOfStock && "opacity-50 cursor-not-allowed bg-slate-50 dark:bg-slate-900 text-slate-400 decoration-slate-400"
                            )}
                        >
                            <div className="flex flex-col items-start gap-0.5">
                                <span>{variant.name}</span>
                                <span className="text-xs opacity-80 font-normal">
                                    {formatGBP(variant.price)}
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
