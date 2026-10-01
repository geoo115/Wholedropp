"use client";

import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "accent" | "glass" | "destructive";
type ButtonSize = "sm" | "md" | "lg" | "xl" | "icon";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  shine?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading, leftIcon, rightIcon, shine, children, disabled, ...props }, ref) => {

    // Map variants to globals.css classes
    const variantClass: Record<ButtonVariant, string> = {
      primary: "btn-premium", // Upgraded to Premium
      secondary: "btn-secondary",
      outline: "btn-outline",
      ghost: "btn-ghost",
      danger: "btn-danger",
      destructive: "bg-red-500 text-white hover:bg-red-600 focus-visible:ring-red-500",
      accent: "btn-accent",
      glass: "backdrop-blur-md bg-white/10 border border-white/20 text-white hover:bg-white/20 shadow-lg",
    };

    const sizeClass: Record<ButtonSize, string> = {
      sm: "btn-sm",
      md: "px-5 py-2.5 text-sm", // Default from globals
      lg: "btn-lg min-h-[48px]",
      xl: "h-14 px-8 text-lg",
      icon: "h-11 w-11 flex items-center justify-center p-0",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "btn relative overflow-hidden", // Base class from globals
          variantClass[variant],
          sizeClass[size],
          className
        )}
        {...props}
      >
        {shine && !loading && !disabled && (
          <div className="absolute inset-0 -translate-x-full group-hover:animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        )}

        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            {leftIcon}
            {children}
            {rightIcon}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

export { Button };
export type { ButtonProps };