import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "About Us | Wholedropp B2B Marketplace",
    description: "Learn about Wholedropp's mission to empower independent retailers and connect them with trusted UK suppliers.",
};

export default function AboutLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
