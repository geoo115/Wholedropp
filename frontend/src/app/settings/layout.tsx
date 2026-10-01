import DriverLayoutClient from "@/app/driver/driver-layout-client";
import { DriverErrorBoundary } from "@/components/driver/error-boundary";

export const metadata = {
    title: "Settings - Wholedropp",
    description: "Manage your account and preferences",
};

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
    return (
        <DriverErrorBoundary>
            <DriverLayoutClient>{children}</DriverLayoutClient>
        </DriverErrorBoundary>
    );
}
