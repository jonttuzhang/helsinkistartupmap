import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { config } from "@/lib/config";
import { themeScript } from "@/lib/theme-script";
import { TopBar } from "@/components/TopBar";
import { Footer } from "@/components/Footer";

const description =
  "An interactive map of Helsinki-area startups, their open jobs and upcoming startup events.";

export const metadata: Metadata = {
  metadataBase: new URL(config.siteUrl),
  title: { default: "Helsinki Startup Map", template: "%s · Helsinki Startup Map" },
  description,
  applicationName: "Helsinki Startup Map",
  openGraph: {
    type: "website",
    siteName: "Helsinki Startup Map",
    title: "Helsinki Startup Map",
    description,
    locale: "en_GB",
    url: "/",
  },
  twitter: { card: "summary_large_image", title: "Helsinki Startup Map", description },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#151b22" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <TopBar />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
