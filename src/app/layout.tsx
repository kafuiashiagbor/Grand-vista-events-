import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: { default: "Grand Vista Admin", template: "%s · Grand Vista Admin" },
  description: "Bookings, inventory, incidents and reports for Grand Vista Events Centre.",
  robots: { index: false, follow: false },
  icons: { icon: "/logo.jpg" },
};

export const viewport: Viewport = {
  themeColor: "#f5efe4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GH" className={`${jost.variable} ${cormorant.variable} h-full antialiased`}>
      <body className="min-h-full bg-sand text-bark">{children}</body>
    </html>
  );
}
