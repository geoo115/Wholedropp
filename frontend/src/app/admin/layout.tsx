
import AddminLayoutClient from "./admin-layout-client";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Admin Dashboard | Wholedropp",
    description: "Monitor platform health, manage orders, and approve vendors.",
};

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <AddminLayoutClient>{children}</AddminLayoutClient>;
}
