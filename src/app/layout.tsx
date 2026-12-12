import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartContext";
import { BreSplashOverlay } from "@/components/store/BreSplashOverlay";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bondhu Refrigeration & Electronics | Sales, Service & Mirpur Pickup",
  description:
    "Official home appliances, Inverter ACs, Refrigerators, Smart TVs, Home Repair & Mirpur Home Pickup by Bondhu Refrigeration & Electronics (BRE).",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#1E2574",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(sessionStorage.getItem('bre_splash_seen')==='1'||window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.dataset.breSplash='done';}}catch(e){}",
          }}
        />
      </head>
      <body className="font-sans antialiased bg-white text-bre-ink" suppressHydrationWarning>
        <BreSplashOverlay />
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
