import DriverLayoutClient from "./driver-layout-client";
import { DriverErrorBoundary } from "@/components/driver/error-boundary";
import { ServiceWorkerRegistration } from "@/components/driver/service-worker-registration";

export const metadata = {
  title: "Driver Dashboard - Wholedropp",
  description: "Manage your deliveries and earnings",
  manifest: "/manifest.json",
};

export default function DriverLayout({ children }: { children: React.ReactNode }) {
  return (
    <DriverErrorBoundary>
      <ServiceWorkerRegistration />
      <DriverLayoutClient>{children}</DriverLayoutClient>
    </DriverErrorBoundary>
  );
}
