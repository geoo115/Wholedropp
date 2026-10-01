"use client";

import { ReactNode } from "react";
import { X, Check, AlertCircle, Clock, Truck, Package, Star } from "lucide-react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "outline"
  | "destructive"
  | "ghost";

type BadgeSize = "xs" | "sm" | "md" | "lg";

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: ReactNode;
  removable?: boolean;
  onRemove?: () => void;
  className?: string;
  pulse?: boolean;
  dot?: boolean;
  dotColor?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 shadow-sm",
  primary: "bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800 shadow-sm",
  secondary: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 shadow-sm",
  success: "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800 shadow-sm",
  warning: "bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800 shadow-sm",
  danger: "bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800 shadow-sm",
  info: "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800 shadow-sm",
  outline: "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 shadow-sm",
  destructive: "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800 shadow-sm",
  ghost: "bg-transparent text-slate-600 dark:text-slate-400 border-transparent hover:bg-slate-50 dark:hover:bg-slate-800",
};

const sizeClasses: Record<BadgeSize, string> = {
  xs: "text-xs px-1.5 py-0.5 gap-1",
  sm: "text-xs px-2 py-0.5 gap-1",
  md: "text-sm px-2.5 py-1 gap-1.5",
  lg: "text-base px-3 py-1.5 gap-2",
};

const iconSizes: Record<BadgeSize, string> = {
  xs: "h-2.5 w-2.5",
  sm: "h-3 w-3",
  md: "h-3.5 w-3.5",
  lg: "h-4 w-4",
};

export function Badge({
  children,
  variant = "default",
  size = "sm",
  icon,
  removable = false,
  onRemove,
  className,
  pulse = false,
  dot = false,
  dotColor,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border whitespace-nowrap transition-all duration-200 hover:scale-105 hover:shadow-md cursor-default",
        variantClasses[variant],
        sizeClasses[size],
        pulse && "animate-pulse",
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            "w-1.5 h-1.5 rounded-full flex-shrink-0",
            dotColor || (variant === "success" ? "bg-accent-500" :
              variant === "warning" ? "bg-yellow-500" :
                variant === "danger" ? "bg-danger-500" :
                  variant === "primary" ? "bg-primary-500" :
                    "bg-slate-400")
          )}
        />
      )}
      {icon && (
        <span className={cn("flex-shrink-0", iconSizes[size])}>
          {icon}
        </span>
      )}
      {children}
      {removable && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove?.();
          }}
          className={cn(
            "flex-shrink-0 rounded-full hover:bg-black/10 transition-colors p-0.5 -mr-1",
            iconSizes[size]
          )}
        >
          <X className="h-full w-full" />
        </button>
      )}
    </span>
  );
}

// Order Status Badge
type OrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled" | "refunded" | "confirmed" | "out_for_delivery" | "preparing" | string;

const orderStatusConfig: Record<string, { variant: BadgeVariant; icon: typeof Clock; label: string }> = {
  pending: { variant: "warning", icon: Clock, label: "Pending" },
  confirmed: { variant: "info", icon: Check, label: "Confirmed" },
  processing: { variant: "info", icon: Package, label: "Processing" },
  preparing: { variant: "info", icon: Package, label: "Preparing" },
  shipped: { variant: "primary", icon: Truck, label: "Shipped" },
  out_for_delivery: { variant: "primary", icon: Truck, label: "Out for Delivery" },
  delivered: { variant: "success", icon: Check, label: "Delivered" },
  cancelled: { variant: "danger", icon: X, label: "Cancelled" },
  refunded: { variant: "default", icon: AlertCircle, label: "Refunded" },
};

// Default config for unknown statuses
const defaultStatusConfig = { variant: "default" as BadgeVariant, icon: Clock, label: "Unknown" };

export function OrderStatusBadge({
  status,
  size = "sm",
  className
}: {
  status: OrderStatus;
  size?: BadgeSize;
  className?: string;
}) {
  const config = orderStatusConfig[status] || defaultStatusConfig;
  const Icon = config.icon;
  const label = config.label || status?.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()) || "Unknown";

  return (
    <Badge
      variant={config.variant}
      size={size}
      icon={<Icon className={iconSizes[size]} />}
      className={className}
    >
      {label}
    </Badge>
  );
}

// Deal Status Badge
type DealStatus = "active" | "unlocked" | "expired" | "coming-soon" | string;

const dealStatusConfig: Record<string, { variant: BadgeVariant; label: string }> = {
  active: { variant: "primary", label: "Active Deal" },
  unlocked: { variant: "success", label: "Deal Unlocked!" },
  expired: { variant: "default", label: "Expired" },
  "coming-soon": { variant: "info", label: "Coming Soon" },
};

// Default config for unknown deal statuses
const defaultDealStatusConfig = { variant: "default" as BadgeVariant, label: "Deal" };

export function DealStatusBadge({
  status,
  size = "sm",
  className
}: {
  status: DealStatus;
  size?: BadgeSize;
  className?: string;
}) {
  const config = dealStatusConfig[status] || defaultDealStatusConfig;

  return (
    <Badge
      variant={config.variant}
      size={size}
      pulse={status === "unlocked"}
      className={className}
    >
      {config.label}
    </Badge>
  );
}

// Vendor Badge (Verified, Top Rated, etc.)
type VendorBadgeType = "verified" | "top-rated" | "new" | "featured" | string;

const vendorBadgeConfig: Record<string, { variant: BadgeVariant; icon: typeof Check; label: string }> = {
  verified: { variant: "success", icon: Check, label: "Verified" },
  "top-rated": { variant: "warning", icon: Star, label: "Top Rated" },
  new: { variant: "info", icon: Clock, label: "New" },
  featured: { variant: "primary", icon: Star, label: "Featured" },
};

// Default config for unknown vendor badge types
const defaultVendorBadgeConfig = { variant: "default" as BadgeVariant, icon: Check, label: "Vendor" };

export function VendorBadge({
  type,
  size = "sm",
  className
}: {
  type: VendorBadgeType;
  size?: BadgeSize;
  className?: string;
}) {
  const config = vendorBadgeConfig[type] || defaultVendorBadgeConfig;
  const Icon = config.icon;

  return (
    <Badge
      variant={config.variant}
      size={size}
      icon={<Icon className={cn(iconSizes[size], type === "top-rated" && "fill-current")} />}
      className={className}
    >
      {config.label}
    </Badge>
  );
}

// Category Chip
export function CategoryChip({
  label,
  selected = false,
  onClick,
  size = "md",
  className,
}: {
  label: string;
  selected?: boolean;
  onClick?: () => void;
  size?: BadgeSize;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center font-medium rounded-full border transition-all",
        sizeClasses[size],
        selected
          ? "bg-primary-600 text-white border-primary-600"
          : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-700 hover:text-primary-600 dark:hover:text-primary-400",
        className
      )}
    >
      {label}
    </button>
  );
}

// Tag Input
export function TagInput({
  tags,
  onAddTag,
  onRemoveTag,
  placeholder = "Add tag...",
  maxTags = 10,
  className,
}: {
  tags: string[];
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
  placeholder?: string;
  maxTags?: number;
  className?: string;
}) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && e.currentTarget.value.trim()) {
      e.preventDefault();
      if (tags.length < maxTags) {
        onAddTag(e.currentTarget.value.trim());
        e.currentTarget.value = "";
      }
    }
  };

  return (
    <div className={cn(
      "flex flex-wrap gap-2 p-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-100 dark:focus-within:ring-primary-900 transition-all",
      className
    )}>
      {tags.map((tag) => (
        <Badge
          key={tag}
          variant="primary"
          size="md"
          removable
          onRemove={() => onRemoveTag(tag)}
        >
          {tag}
        </Badge>
      ))}
      {tags.length < maxTags && (
        <input
          type="text"
          placeholder={tags.length === 0 ? placeholder : ""}
          onKeyDown={handleKeyDown}
          className="flex-1 min-w-[100px] outline-none text-sm bg-transparent"
        />
      )}
    </div>
  );
}

// Notification Badge (Number)
export function NotificationBadge({
  count,
  max = 99,
  className,
}: {
  count: number;
  max?: number;
  className?: string;
}) {
  if (count <= 0) return null;

  const displayCount = count > max ? `${max}+` : count.toString();

  return (
    <span className={cn(
      "inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 text-xs font-bold bg-danger-500 text-white rounded-full",
      className
    )}>
      {displayCount}
    </span>
  );
}

// ============================================================================
// ADMIN STATUS BADGES - Standardized for all admin pages
// ============================================================================

// Generic Status Badge - For any status string
type GenericStatus = "active" | "inactive" | "pending" | "approved" | "rejected" | "suspended" | "verified" | "unverified" | "open" | "closed" | "in_progress" | "resolved" | "elite" | "high" | "medium" | "low" | string;

const genericStatusConfig: Record<string, { variant: BadgeVariant; label?: string }> = {
  // General statuses
  active: { variant: "success", label: "Active" },
  inactive: { variant: "default", label: "Inactive" },
  pending: { variant: "warning", label: "Pending" },
  approved: { variant: "success", label: "Approved" },
  rejected: { variant: "danger", label: "Rejected" },
  suspended: { variant: "danger", label: "Suspended" },
  verified: { variant: "success", label: "Verified" },
  unverified: { variant: "warning", label: "Unverified" },

  // Ticket statuses
  open: { variant: "danger", label: "Open" },
  closed: { variant: "default", label: "Closed" },
  in_progress: { variant: "info", label: "In Progress" },
  resolved: { variant: "success", label: "Resolved" },

  // Priority levels
  high: { variant: "danger", label: "High" },
  medium: { variant: "warning", label: "Medium" },
  low: { variant: "default", label: "Low" },

  // Special statuses
  elite: { variant: "primary", label: "Elite" },
};

export function StatusBadge({
  status,
  size = "sm",
  className,
  customLabel,
}: {
  status: GenericStatus;
  size?: BadgeSize;
  className?: string;
  customLabel?: string;
}) {
  const normalizedStatus = status?.toLowerCase().replace(/\s+/g, "_") || "pending";
  const config = genericStatusConfig[normalizedStatus] || { variant: "default" as BadgeVariant };
  const label = customLabel || config.label || status?.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());

  return (
    <Badge
      variant={config.variant}
      size={size}
      className={className}
    >
      {label}
    </Badge>
  );
}

// Vendor Status Badge
export type VendorStatus = "pending" | "active" | "approved" | "suspended";

export function VendorStatusBadge({
  status,
  size = "sm",
  className,
}: {
  status: VendorStatus;
  size?: BadgeSize;
  className?: string;
}) {
  const config: Record<VendorStatus, { variant: BadgeVariant; label: string }> = {
    pending: { variant: "warning", label: "Pending Review" },
    active: { variant: "success", label: "Active" },
    approved: { variant: "success", label: "Approved" },
    suspended: { variant: "danger", label: "Suspended" },
  };

  const statusConfig = config[status] || config.pending;

  return (
    <Badge variant={statusConfig.variant} size={size} className={className}>
      {statusConfig.label}
    </Badge>
  );
}

// User Verification Status Badge
export type UserVerificationStatus = "verified" | "pending" | "unverified" | "rejected";

export function UserStatusBadge({
  status,
  size = "sm",
  className,
}: {
  status: UserVerificationStatus;
  size?: BadgeSize;
  className?: string;
}) {
  const config: Record<UserVerificationStatus, { variant: BadgeVariant; label: string }> = {
    verified: { variant: "success", label: "Verified" },
    pending: { variant: "warning", label: "Pending" },
    unverified: { variant: "default", label: "Unverified" },
    rejected: { variant: "danger", label: "Rejected" },
  };

  const statusConfig = config[status] || config.pending;

  return (
    <Badge variant={statusConfig.variant} size={size} className={className}>
      {statusConfig.label}
    </Badge>
  );
}

// Refund/Dispute Status Badge
export type RefundStatus = "pending" | "approved" | "rejected" | "processed";

export function RefundStatusBadge({
  status,
  size = "sm",
  className,
}: {
  status: RefundStatus;
  size?: BadgeSize;
  className?: string;
}) {
  const config: Record<RefundStatus, { variant: BadgeVariant; label: string }> = {
    pending: { variant: "warning", label: "Pending" },
    approved: { variant: "info", label: "Approved" },
    rejected: { variant: "danger", label: "Rejected" },
    processed: { variant: "success", label: "Processed" },
  };

  const statusConfig = config[status] || config.pending;

  return (
    <Badge variant={statusConfig.variant} size={size} className={className}>
      {statusConfig.label}
    </Badge>
  );
}

// Priority Badge
export type PriorityLevel = "high" | "medium" | "low" | "urgent";

export function PriorityBadge({
  priority,
  size = "sm",
  className,
}: {
  priority: PriorityLevel;
  size?: BadgeSize;
  className?: string;
}) {
  const config: Record<PriorityLevel, { variant: BadgeVariant; label: string }> = {
    urgent: { variant: "danger", label: "Urgent" },
    high: { variant: "danger", label: "High" },
    medium: { variant: "warning", label: "Medium" },
    low: { variant: "default", label: "Low" },
  };

  const priorityConfig = config[priority] || config.medium;

  return (
    <Badge variant={priorityConfig.variant} size={size} className={className}>
      {priorityConfig.label}
    </Badge>
  );
}
