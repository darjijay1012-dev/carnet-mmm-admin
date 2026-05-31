import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { Toaster } from "react-hot-toast";

import { QueryProvider } from "@/lib/providers/query-provider";
import { SessionBridge } from "@/lib/providers/session-bridge";

import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Carnet MMM",
  description: "Admin panel for Carnet MMM, Godhra",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className={`${poppins.variable} font-sans antialiased h-full bg-background`}>
        <QueryProvider>
          <SessionBridge>{children}</SessionBridge>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                borderRadius: 12,
                fontFamily: "var(--font-poppins), sans-serif",
                fontSize: 13,
              },
            }}
          />
        </QueryProvider>
      </body>
    </html>
  );
}
