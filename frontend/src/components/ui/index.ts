// UI Component Library Index
// Import components from this file for easy access

// Feedback & Status
export type { Toast } from "./toast";
export { ToastProvider, ToastViewport } from "./toast";
export { useToast } from "./use-toast";
export { Skeleton } from "./skeleton";
export { ProductCardSkeleton } from "../skeletons/product-card-skeleton";
export { CartSkeleton } from "../skeletons/cart-skeleton";
export { DashboardSkeleton } from "../skeletons/dashboard-skeleton";
export { Progress, CircularProgress, StepProgress } from "./progress";
export { EmptyState, EmptyCart, EmptySearch, EmptyWishlist, EmptyOrders, ErrorState, OfflineState, ComingSoon } from "./empty-state";

// Interactive Elements
export { Modal, ModalBody, ModalFooter, ConfirmModal } from "./modal";
export { Rating, RatingBadge, ReviewStars } from "./rating";
export { SearchBar, QuickSearch } from "./search-bar";

// Data Display
export { Avatar, AvatarGroup, AvatarWithLabel } from "./avatar";
export { Badge, OrderStatusBadge, DealStatusBadge, VendorBadge, CategoryChip, TagInput, NotificationBadge } from "./badge";
export { ImageWithFallback, ProductImage, AvatarImage, VendorLogo, CategoryImage, ImageUploadPlaceholder } from "./image-with-fallback";

// Re-export existing components
export { Button, type ButtonProps } from "./button";
export { Input, type InputProps } from "./input";
