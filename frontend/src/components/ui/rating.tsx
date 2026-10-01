"use client";

import { Star, StarHalf } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingProps {
  value: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
  showCount?: boolean;
  count?: number;
  interactive?: boolean;
  onChange?: (value: number) => void;
  className?: string;
}

export function Rating({
  value,
  max = 5,
  size = "md",
  showValue = false,
  showCount = false,
  count = 0,
  interactive = false,
  onChange,
  className,
}: RatingProps) {
  const sizeClasses = {
    sm: "h-3.5 w-3.5",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  const handleClick = (index: number) => {
    if (interactive && onChange) {
      onChange(index + 1);
    }
  };

  const renderStar = (index: number) => {
    const filled = index < Math.floor(value);
    const halfFilled = !filled && index < value && index >= Math.floor(value);

    return (
      <button
        key={index}
        type="button"
        disabled={!interactive}
        onClick={() => handleClick(index)}
        className={cn(
          "transition-transform",
          interactive && "cursor-pointer hover:scale-110 focus:outline-none focus:scale-110",
          !interactive && "cursor-default"
        )}
      >
        {halfFilled ? (
          <div className="relative">
            <Star className={cn(sizeClasses[size], "text-slate-200 fill-slate-200")} />
            <div className="absolute inset-0 overflow-hidden w-1/2">
              <Star className={cn(sizeClasses[size], "text-yellow-400 fill-yellow-400")} />
            </div>
          </div>
        ) : (
          <Star
            className={cn(
              sizeClasses[size],
              filled ? "text-yellow-400 fill-yellow-400" : "text-slate-200 fill-slate-200"
            )}
          />
        )}
      </button>
    );
  };

  return (
    <div className={cn("inline-flex items-center gap-1", className)}>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: max }).map((_, i) => renderStar(i))}
      </div>
      
      {showValue && (
        <span className="text-sm font-medium text-slate-700 ml-1">
          {value.toFixed(1)}
        </span>
      )}
      
      {showCount && (
        <span className="text-sm text-slate-500 ml-1">
          ({count.toLocaleString()})
        </span>
      )}
    </div>
  );
}

// Compact Rating Display
interface RatingBadgeProps {
  value: number;
  size?: "sm" | "md";
  className?: string;
}

export function RatingBadge({ value, size = "md", className }: RatingBadgeProps) {
  const sizeClasses = {
    sm: "text-xs px-1.5 py-0.5",
    md: "text-sm px-2 py-1",
  };

  const starSizes = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 bg-yellow-50 text-yellow-700 rounded-lg font-medium",
        sizeClasses[size],
        className
      )}
    >
      <Star className={cn(starSizes[size], "text-yellow-400 fill-yellow-400")} />
      <span>{value.toFixed(1)}</span>
    </div>
  );
}

// Review Stars for Forms
interface ReviewStarsProps {
  value: number;
  onChange: (value: number) => void;
  size?: "md" | "lg";
  className?: string;
}

export function ReviewStars({ value, onChange, size = "lg", className }: ReviewStarsProps) {
  const labels = ["Poor", "Fair", "Good", "Very Good", "Excellent"];
  
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((rating) => (
          <button
            key={rating}
            type="button"
            onClick={() => onChange(rating)}
            className="p-1 transition-transform hover:scale-110 focus:outline-none focus:scale-110"
          >
            <Star
              className={cn(
                size === "lg" ? "h-8 w-8" : "h-6 w-6",
                rating <= value
                  ? "text-yellow-400 fill-yellow-400"
                  : "text-slate-200 fill-slate-200"
              )}
            />
          </button>
        ))}
      </div>
      {value > 0 && (
        <p className="text-sm text-slate-600">{labels[value - 1]}</p>
      )}
    </div>
  );
}
