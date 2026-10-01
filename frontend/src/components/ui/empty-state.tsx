"use client";

import { ReactNode } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Package,
  Heart,
  Search,
  Bell,
  FileText,
  Users,
  Store,
  MessageSquare,
  FolderOpen,
  AlertCircle,
  Wifi,
  CloudOff,
  Lock,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";

type EmptyStateType =
  | "cart"
  | "products"
  | "wishlist"
  | "search"
  | "notifications"
  | "orders"
  | "vendors"
  | "messages"
  | "files"
  | "error"
  | "offline"
  | "unauthorized"
  | "coming-soon"
  | "generic";

interface EmptyStateProps {
  type?: EmptyStateType;
  title?: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  icon?: ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const defaultContent: Record<EmptyStateType, { icon: typeof ShoppingCart; title: string; description: string }> = {
  cart: {
    icon: ShoppingCart,
    title: "Your cart is empty",
    description: "Looks like you haven't added anything to your cart yet. Start shopping to discover great group deals!",
  },
  products: {
    icon: Package,
    title: "No products found",
    description: "We couldn't find any products matching your criteria. Try adjusting your filters or search terms.",
  },
  wishlist: {
    icon: Heart,
    title: "Your wishlist is empty",
    description: "Save items you love by clicking the heart icon. You'll be notified when they go on sale!",
  },
  search: {
    icon: Search,
    title: "No results found",
    description: "We couldn't find anything matching your search. Try different keywords or browse our categories.",
  },
  notifications: {
    icon: Bell,
    title: "No notifications",
    description: "You're all caught up! We'll notify you when there's something new.",
  },
  orders: {
    icon: FileText,
    title: "No orders yet",
    description: "You haven't placed any orders yet. Start shopping to see your order history here.",
  },
  vendors: {
    icon: Store,
    title: "No vendors found",
    description: "We couldn't find any vendors matching your criteria. Try adjusting your search.",
  },
  messages: {
    icon: MessageSquare,
    title: "No messages",
    description: "Your inbox is empty. Start a conversation with a vendor or our support team.",
  },
  files: {
    icon: FolderOpen,
    title: "No files",
    description: "There are no files here yet. Upload some files to get started.",
  },
  error: {
    icon: AlertCircle,
    title: "Something went wrong",
    description: "We encountered an error while loading this content. Please try again later.",
  },
  offline: {
    icon: CloudOff,
    title: "You're offline",
    description: "Please check your internet connection and try again.",
  },
  unauthorized: {
    icon: Lock,
    title: "Access denied",
    description: "You don't have permission to view this content. Please log in or contact support.",
  },
  "coming-soon": {
    icon: Clock,
    title: "Coming soon",
    description: "This feature is currently under development. Check back later!",
  },
  generic: {
    icon: FolderOpen,
    title: "Nothing here",
    description: "There's nothing to display at the moment.",
  },
};

export function EmptyState({
  type = "generic",
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  icon,
  className,
  size = "md",
}: EmptyStateProps) {
  const defaultState = defaultContent[type];
  const IconComponent = defaultState.icon;

  const sizeClasses = {
    sm: {
      container: "py-8",
      icon: "w-12 h-12",
      iconWrapper: "w-20 h-20 mb-4",
      title: "text-lg",
      description: "text-sm",
    },
    md: {
      container: "py-12",
      icon: "w-16 h-16",
      iconWrapper: "w-28 h-28 mb-6",
      title: "text-xl",
      description: "text-base",
    },
    lg: {
      container: "py-16",
      icon: "w-20 h-20",
      iconWrapper: "w-36 h-36 mb-8",
      title: "text-2xl",
      description: "text-lg",
    },
  };

  const sizes = sizeClasses[size];

  return (
    <div className={cn(
      "flex flex-col items-center justify-center text-center px-4",
      sizes.container,
      className
    )}>
      {/* Icon */}
      <div className={cn(
        "rounded-full bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center",
        sizes.iconWrapper
      )}>
        {icon || (
          <IconComponent className={cn("text-slate-400 dark:text-slate-500", sizes.icon)} />
        )}
      </div>

      {/* Title */}
      <h3 className={cn(
        "font-bold text-slate-900 dark:text-white mb-2",
        sizes.title
      )}>
        {title || defaultState.title}
      </h3>

      {/* Description */}
      <p className={cn(
        "text-slate-500 dark:text-slate-400 max-w-md mb-6",
        sizes.description
      )}>
        {description || defaultState.description}
      </p>

      {/* Action Button */}
      {(actionLabel && (actionHref || onAction)) && (
        actionHref ? (
          <Link href={actionHref} className="btn btn-primary">
            {actionLabel}
          </Link>
        ) : (
          <button onClick={onAction} className="btn btn-primary">
            {actionLabel}
          </button>
        )
      )}
    </div>
  );
}

// Specialized Empty States
export function EmptyCart({ className }: { className?: string }) {
  return (
    <EmptyState
      type="cart"
      actionLabel="Browse Products"
      actionHref="/products"
      className={className}
    />
  );
}

export function EmptySearch({
  query,
  className
}: {
  query?: string;
  className?: string;
}) {
  return (
    <EmptyState
      type="search"
      title={query ? `No results for "${query}"` : "No results found"}
      description="Try using different keywords or checking your spelling."
      actionLabel="Clear Search"
      actionHref="/products"
      className={className}
    />
  );
}

export function EmptyWishlist({ className }: { className?: string }) {
  return (
    <EmptyState
      type="wishlist"
      actionLabel="Discover Products"
      actionHref="/products"
      className={className}
    />
  );
}

export function EmptyOrders({ className }: { className?: string }) {
  return (
    <EmptyState
      type="orders"
      actionLabel="Start Shopping"
      actionHref="/products"
      className={className}
    />
  );
}

export function ErrorState({
  onRetry,
  className
}: {
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <EmptyState
      type="error"
      actionLabel="Try Again"
      onAction={onRetry}
      className={className}
    />
  );
}

export function OfflineState({ className }: { className?: string }) {
  return (
    <EmptyState
      type="offline"
      actionLabel="Retry"
      onAction={() => window.location.reload()}
      className={className}
    />
  );
}

export function ComingSoon({
  feature,
  className
}: {
  feature?: string;
  className?: string;
}) {
  return (
    <EmptyState
      type="coming-soon"
      title={feature ? `${feature} Coming Soon` : "Coming Soon"}
      actionLabel="Go Back"
      actionHref="/"
      className={className}
    />
  );
}
