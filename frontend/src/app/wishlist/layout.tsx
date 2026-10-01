import DashboardLayout from "@/app/dashboard/layout";

export const metadata = {
    title: "Wishlist - Wholedropp",
    description: "Your saved products",
};

export default function WishlistLayout({ children }: { children: React.ReactNode }) {
    return <DashboardLayout>{children}</DashboardLayout>;
}
