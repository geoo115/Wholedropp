import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: 'swap',
  preload: true,
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: 'swap',
  preload: true,
});

export const metadata: Metadata = {
  title: "Wholedropp - Premium B2B Marketplace",
  description: "The trusted high-frequency trading platform for wholesale buyers and sellers. Save more, grow together.",
  icons: {
    icon: "/grid.svg",
  },
};

import { Providers } from "@/components/providers";
import { ThemeProvider } from "@/components/theme-provider";
import { ReferralTracker } from "@/components/referral-tracker";
import { ChatLoader } from "@/components/chat-loader";
import { FloatingCart } from "@/components/cart/floating-cart";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { MobileBottomNav } from "@/components/layout/mobile-nav";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${spaceGrotesk.variable} font-sans antialiased bg-background text-foreground`}>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:top-4 focus:left-4 focus:px-4 focus:py-2 focus:bg-white focus:text-primary-600 focus:font-bold focus:rounded-lg focus:shadow-xl focus:ring-2 focus:ring-primary-500 transition-all">
          Skip to content
        </a>
        <Providers>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
            storageKey="wholedropp-theme"
          >
            <OfflineBanner />
            <ReferralTracker />
            {children}
            <ChatLoader />
            <FloatingCart />
            <FloatingCart />
            <InstallPrompt />
            <MobileBottomNav />
          </ThemeProvider>
        </Providers>
      </body>
    </html>
  );
}
