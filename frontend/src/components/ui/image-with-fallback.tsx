"use client";

import { useState, useEffect } from "react";
import Image, { ImageProps } from "next/image";
import { Package, ImageOff, User, Store, Camera } from "lucide-react";
import { cn } from "@/lib/utils";

type FallbackType = "product" | "avatar" | "vendor" | "category" | "generic";

interface ImageWithFallbackProps extends Omit<ImageProps, "src" | "onError"> {
  src?: string | null;
  fallbackType?: FallbackType;
  fallbackText?: string;
  className?: string;
  containerClassName?: string;
}

// Fallback icons based on type
const fallbackIcons = {
  product: Package,
  avatar: User,
  vendor: Store,
  category: Package,
  generic: ImageOff,
};

// Fallback background colors based on type
const fallbackColors = {
  product: "from-slate-100 to-slate-200",
  avatar: "from-primary-100 to-primary-200",
  vendor: "from-accent-100 to-accent-200",
  category: "from-blue-100 to-blue-200",
  generic: "from-slate-100 to-slate-200",
};

// Generate a consistent color based on text
function getColorFromText(text: string): string {
  const colors = [
    "from-primary-100 to-primary-200",
    "from-accent-100 to-accent-200",
    "from-blue-100 to-blue-200",
    "from-purple-100 to-purple-200",
    "from-pink-100 to-pink-200",
    "from-orange-100 to-orange-200",
    "from-teal-100 to-teal-200",
  ];
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = text.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function ImageWithFallback({
  src,
  alt,
  fallbackType = "generic",
  fallbackText,
  className,
  containerClassName,
  fill,
  width,
  height,
  // Extract Next.js Image specific props so they don't get passed to native <img>
  sizes,
  priority,
  quality,
  placeholder,
  blurDataURL,
  unoptimized,
  loader,
  ...props
}: ImageWithFallbackProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Reset state when src changes
  useEffect(() => {
    setHasError(false);
    setIsLoaded(false);
  }, [src]);

  const FallbackIcon = fallbackIcons[fallbackType];
  const fallbackColor = fallbackText
    ? getColorFromText(fallbackText)
    : fallbackColors[fallbackType];

  // Check if external URL (use native img for these)
  const isExternalUrl = typeof src === 'string' && (src.startsWith('http://') || src.startsWith('https://'));

  // Show fallback if no src or error
  if (!src || hasError) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br",
          fallbackColor,
          fill && "absolute inset-0",
          containerClassName || className
        )}
        style={!fill ? { width: width as number, height: height as number } : undefined}
      >
        {fallbackText ? (
          <span className={cn(
            "font-semibold text-slate-600",
            fallbackType === "avatar" ? "text-lg" : "text-xl"
          )}>
            {fallbackText.slice(0, 2).toUpperCase()}
          </span>
        ) : (
          <FallbackIcon className={cn(
            "text-slate-400",
            fallbackType === "avatar" ? "h-8 w-8" : "h-12 w-12"
          )} />
        )}
      </div>
    );
  }

  // For external URLs, use native <img> to avoid Next.js image optimization hostname requirements
  if (isExternalUrl) {
    return (
      <div className={cn(
        fill ? "absolute inset-0" : "relative",
        "overflow-hidden",
        containerClassName
      )}>
        {/* Loading skeleton - shows behind the image */}
        {!isLoaded && (
          <div className="absolute inset-0 bg-slate-200 animate-pulse" />
        )}
        <img
          src={src}
          alt={alt || ""}
          onError={() => setHasError(true)}
          onLoad={() => setIsLoaded(true)}
          loading="lazy"
          decoding="async"
          className={cn(
            fill ? "absolute inset-0 w-full h-full object-cover" : "w-full h-auto object-cover",
            className
          )}
        />
      </div>
    );
  }

  // For local/relative URLs, use Next.js Image component
  return (
    <div className={cn(
      fill ? "absolute inset-0" : "relative",
      "overflow-hidden",
      containerClassName
    )}>
      {!isLoaded && (
        <div className="absolute inset-0 bg-slate-200 animate-pulse" />
      )}
      <Image
        src={src as any}
        alt={alt || ""}
        fill={fill}
        width={!fill ? width : undefined}
        height={!fill ? height : undefined}
        sizes={sizes}
        priority={priority}
        quality={quality}
        placeholder={placeholder || (src && !src.endsWith(".svg") ? "blur" : undefined)}
        blurDataURL={blurDataURL || "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII="}
        unoptimized={unoptimized}
        loader={loader}
        className={cn(
          className,
          "transition-opacity duration-300",
          isLoaded ? "opacity-100" : "opacity-0"
        )}
        onError={() => setHasError(true)}
        onLoad={() => setIsLoaded(true)}
        {...props}
      />
    </div>
  );
}

// Product Image Component
export function ProductImage({
  src,
  alt,
  className,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
  priority = false,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  return (
    <div className={cn("relative w-full aspect-square bg-slate-100 rounded-lg overflow-hidden", className)}>
      <ImageWithFallback
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        fallbackType="product"
        className="object-cover"
      />
    </div>
  );
}

// Avatar Image Component
export function AvatarImage({
  src,
  name,
  size = "md",
  showStatus,
  status,
}: {
  src?: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  showStatus?: boolean;
  status?: "online" | "offline" | "busy" | "away";
}) {
  const sizeClasses = {
    xs: "w-6 h-6 text-xs",
    sm: "w-8 h-8 text-sm",
    md: "w-10 h-10 text-base",
    lg: "w-12 h-12 text-lg",
    xl: "w-16 h-16 text-xl",
  };

  const statusSizes = {
    xs: "w-2 h-2",
    sm: "w-2.5 h-2.5",
    md: "w-3 h-3",
    lg: "w-3.5 h-3.5",
    xl: "w-4 h-4",
  };

  const statusColors = {
    online: "bg-green-500",
    offline: "bg-slate-400",
    busy: "bg-danger-500",
    away: "bg-yellow-500",
  };

  return (
    <div className={cn("relative rounded-full overflow-hidden flex-shrink-0", sizeClasses[size])}>
      <ImageWithFallback
        src={src}
        alt={name}
        fill
        sizes={size === "xl" ? "64px" : size === "lg" ? "48px" : "40px"}
        fallbackType="avatar"
        fallbackText={name}
        className="object-cover"
      />
      {showStatus && status && (
        <span className={cn(
          "absolute bottom-0 right-0 rounded-full ring-2 ring-white",
          statusSizes[size],
          statusColors[status]
        )} />
      )}
    </div>
  );
}

// Vendor Logo Component
export function VendorLogo({
  src,
  name,
  size = "md",
  className,
}: {
  src?: string | null;
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-12 h-12 text-sm",
    lg: "w-16 h-16 text-lg",
  };

  return (
    <div className={cn(
      "relative rounded-xl overflow-hidden flex-shrink-0 border border-slate-100",
      sizeClasses[size],
      className
    )}>
      <ImageWithFallback
        src={src}
        alt={name}
        fill
        sizes={size === "lg" ? "64px" : size === "md" ? "48px" : "32px"}
        fallbackType="vendor"
        fallbackText={name}
        className="object-cover"
      />
    </div>
  );
}

// Category Image Component
export function CategoryImage({
  src,
  name,
  className,
}: {
  src?: string | null;
  name: string;
  className?: string;
}) {
  return (
    <div className={cn("relative w-full aspect-video bg-slate-100 rounded-xl overflow-hidden", className)}>
      <ImageWithFallback
        src={src}
        alt={name}
        fill
        sizes="(max-width: 768px) 100vw, 33vw"
        fallbackType="category"
        fallbackText={name}
        className="object-cover"
      />
      {/* Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
    </div>
  );
}

// Image Upload Placeholder
export function ImageUploadPlaceholder({
  onClick,
  className,
  text = "Click to upload",
}: {
  onClick?: () => void;
  className?: string;
  text?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full aspect-square rounded-xl border-2 border-dashed border-slate-300 bg-slate-50",
        "flex flex-col items-center justify-center gap-2 text-slate-500",
        "hover:border-primary-500 hover:bg-primary-50 hover:text-primary-600",
        "transition-all cursor-pointer",
        className
      )}
    >
      <Camera className="h-8 w-8" />
      <span className="text-sm font-medium">{text}</span>
    </button>
  );
}
