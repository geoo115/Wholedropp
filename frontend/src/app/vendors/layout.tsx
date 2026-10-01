import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Verified Wholesale Vendors | Wholedropp",
    description: "Browse our network of verified UK suppliers. Direct access to manufacturers, growers, and distributors.",
};

export default function VendorsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
