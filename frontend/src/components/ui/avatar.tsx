"use client";

import Image from "next/image";
import { cn, getInitials } from "@/lib/utils";

interface AvatarProps {
  src?: string | null;
  alt?: string;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  status?: "online" | "offline" | "busy" | "away";
  className?: string;
}

export function Avatar({
  src,
  alt = "",
  name = "",
  size = "md",
  status,
  className,
}: AvatarProps) {
  const sizeClasses = {
    xs: "h-6 w-6 text-xs",
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
    xl: "h-16 w-16 text-lg",
    "2xl": "h-20 w-20 text-xl",
  };

  const statusSizes = {
    xs: "h-1.5 w-1.5 border",
    sm: "h-2 w-2 border-[1.5px]",
    md: "h-2.5 w-2.5 border-2",
    lg: "h-3 w-3 border-2",
    xl: "h-4 w-4 border-2",
    "2xl": "h-5 w-5 border-[3px]",
  };

  const statusColors = {
    online: "bg-accent-500",
    offline: "bg-slate-400",
    busy: "bg-danger-500",
    away: "bg-warning-500",
  };

  const initials = getInitials(name || alt);

  // Generate consistent color from name
  const getColorFromName = (name: string) => {
    const colors = [
      "bg-primary-500",
      "bg-accent-500",
      "bg-violet-500",
      "bg-pink-500",
      "bg-orange-500",
      "bg-cyan-500",
      "bg-rose-500",
      "bg-indigo-500",
    ];
    const hash = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  return (
    <div className={cn("relative inline-flex", className)}>
      <div
        className={cn(
          "relative rounded-full overflow-hidden flex items-center justify-center font-semibold text-white",
          sizeClasses[size],
          !src && getColorFromName(name || alt)
        )}
      >
        {src ? (
          <Image
            src={src}
            alt={alt || name}
            fill
            sizes={`(max-width: 768px) ${sizeClasses[size].split(" ")[0].replace("h-", "")}px`}
            className="object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>

      {/* Status indicator */}
      {status && (
        <span
          className={cn(
            "absolute bottom-0 right-0 rounded-full border-white",
            statusSizes[size],
            statusColors[status]
          )}
        />
      )}
    </div>
  );
}

// Avatar Group
interface AvatarGroupProps {
  avatars: Array<{ src?: string; name: string }>;
  max?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function AvatarGroup({ avatars, max = 4, size = "md", className }: AvatarGroupProps) {
  const displayed = avatars.slice(0, max);
  const remaining = avatars.length - max;

  const overlapClasses = {
    sm: "-ml-2",
    md: "-ml-3",
    lg: "-ml-4",
  };

  const remainingSize = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
  };

  return (
    <div className={cn("flex items-center", className)}>
      {displayed.map((avatar, index) => (
        <div
          key={index}
          className={cn(
            "ring-2 ring-white rounded-full",
            index > 0 && overlapClasses[size]
          )}
        >
          <Avatar src={avatar.src} name={avatar.name} size={size} />
        </div>
      ))}
      
      {remaining > 0 && (
        <div
          className={cn(
            "rounded-full bg-slate-200 text-slate-600 font-medium flex items-center justify-center ring-2 ring-white",
            overlapClasses[size],
            remainingSize[size]
          )}
        >
          +{remaining}
        </div>
      )}
    </div>
  );
}

// Avatar with Label
interface AvatarWithLabelProps {
  src?: string;
  name: string;
  subtitle?: string;
  size?: "sm" | "md" | "lg";
  status?: "online" | "offline" | "busy" | "away";
  action?: React.ReactNode;
  className?: string;
}

export function AvatarWithLabel({
  src,
  name,
  subtitle,
  size = "md",
  status,
  action,
  className,
}: AvatarWithLabelProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Avatar src={src} name={name} size={size} status={status} />
      <div className="flex-1 min-w-0">
        <p className={cn(
          "font-medium text-slate-900 truncate",
          size === "sm" && "text-sm",
          size === "lg" && "text-lg"
        )}>
          {name}
        </p>
        {subtitle && (
          <p className={cn(
            "text-slate-500 truncate",
            size === "sm" ? "text-xs" : "text-sm"
          )}>
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}
