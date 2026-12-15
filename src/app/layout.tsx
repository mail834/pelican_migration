import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import TopBar from "@/components/layout/TopBar";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import FloatingContact from "@/components/layout/FloatingContact";
import AssessmentPopup from "@/components/layout/AssessmentPopup";
import { GoogleTagManagerNoScript, GoogleTagManagerScript } from "@/components/layout/GoogleTagManager";
import { SITE_URL, pageMetadata } from "@/lib/seo";

// Self-hosted (Plus Jakarta Sans, latin, variable 400–700) so builds never depend on Google Fonts.
const jakarta = localFont({
  src: "./fonts/PlusJakartaSans-latin-var.woff2",
  variable: "--font-jakarta",
  weight: "400 700",
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMetadata({
    title: "Pelican Migration Consultants | Trusted Immigration Consultants in Dubai",
    description:
      "Pelican Migration Consultants helps you migrate to Canada, Australia, New Zealand and Portugal with personalized guidance, a transparent process and professional support.",
    path: "/",
  }),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${jakarta.variable} antialiased`}>
        <GoogleTagManagerNoScript />
        <TopBar />
        <Header />
        <main>{children}</main>
        <Footer />
        <FloatingContact />
        <AssessmentPopup />
        <GoogleTagManagerScript />
      </body>
    </html>
  );
}
