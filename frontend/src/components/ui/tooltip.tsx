"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface TooltipProviderProps {
    children: React.ReactNode;
}

interface TooltipProps {
    children: React.ReactNode;
}

interface TooltipTriggerProps {
    children: React.ReactNode;
    asChild?: boolean;
}

interface TooltipContentProps {
    children: React.ReactNode;
    className?: string;
}

const TooltipContext = React.createContext<{
    open: boolean;
    setOpen: (open: boolean) => void;
}>({ open: false, setOpen: () => { } });

export function TooltipProvider({ children }: TooltipProviderProps) {
    return <>{children}</>;
}

export function Tooltip({ children }: TooltipProps) {
    const [open, setOpen] = React.useState(false);
    return (
        <TooltipContext.Provider value={{ open, setOpen }}>
            <div className="relative inline-block">
                {children}
            </div>
        </TooltipContext.Provider>
    );
}

export function TooltipTrigger({ children, asChild }: TooltipTriggerProps) {
    const { setOpen } = React.useContext(TooltipContext);

    const handleMouseEnter = () => setOpen(true);
    const handleMouseLeave = () => setOpen(false);

    if (asChild && React.isValidElement(children)) {
        return React.cloneElement(children as React.ReactElement<any>, {
            onMouseEnter: handleMouseEnter,
            onMouseLeave: handleMouseLeave,
        });
    }

    return (
        <span onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
            {children}
        </span>
    );
}

export function TooltipContent({ children, className }: TooltipContentProps) {
    const { open } = React.useContext(TooltipContext);

    if (!open) return null;

    return (
        <div
            className={cn(
                "absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2",
                "px-3 py-2 text-sm rounded-lg shadow-lg",
                "bg-slate-900 text-white",
                "animate-in fade-in-0 zoom-in-95",
                className
            )}
        >
            {children}
            <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-900" />
        </div>
    );
}
