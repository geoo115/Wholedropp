
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Your Cart | Wholedropp",
    description: "Review your wholesale order and proceed to checkout securely.",
};

export default function CartLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return <>{children}</>;
}
