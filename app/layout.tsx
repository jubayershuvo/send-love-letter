import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Send Love Letter: create a surprise for someone you love",
  description: "Build a locked, animated love surprise with a bouquet, songs, photos and a love letter, then share it with one link.",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>💖</text></svg>",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="text-gray-800 antialiased overflow-x-hidden selection:bg-pink-200 selection:text-pink-900">
        {children}
      </body>
    </html>
  );
}
