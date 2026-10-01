"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  variant?: "dark" | "light" | "auto";
  collapsed?: boolean;
  size?: "sm" | "md" | "lg";
}

export function Logo({ className, variant = "auto", collapsed = false, size = "lg" }: LogoProps) {
  const sizeClasses = {
    sm: "w-28 h-9",
    md: "w-40 h-14",
    lg: "w-60 h-20",
  };

  return (
    <div className={cn("flex items-center gap-2 select-none", className)}>
      <div className={cn(
        "relative",
        collapsed ? "w-12 h-12" : sizeClasses[size]
      )}>
        {variant === "auto" ? (
          <>
            <Image
              src="/logo.svg"
              alt="Wholedropp"
              fill
              priority
              className="object-contain dark:hidden"
              sizes={collapsed ? "48px" : size === "md" ? "160px" : size === "sm" ? "112px" : "240px"}
            />
            <Image
              src="/logo-white.svg"
              alt="Wholedropp"
              fill
              priority
              className="object-contain hidden dark:block"
              sizes={collapsed ? "48px" : size === "md" ? "160px" : size === "sm" ? "112px" : "240px"}
            />
          </>
        ) : (
          <Image
            src={variant === "light" ? "/logo-white.svg" : "/logo.svg"}
            alt="Wholedropp"
            fill
            priority
            className="object-contain"
            sizes={collapsed ? "48px" : size === "md" ? "160px" : size === "sm" ? "112px" : "240px"}
          />
        )}
      </div>
    </div>
  );
}
