
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Help Center | Wholedropp Support",
    description: "Get help with orders, payments, shipping, and account management. Contact our support team.",
};

export default function HelpLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return <>{children}</>;
}
