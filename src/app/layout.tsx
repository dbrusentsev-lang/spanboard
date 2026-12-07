import type { Metadata } from "next";
import { Suspense } from "react";
import { Figtree, Fraunces } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DeskProvider } from "@/lib/store";
import "./globals.css";

const sans = Figtree({
  subsets: ["latin"],
  variable: "--font-sans",
});

const heading = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

export const metadata: Metadata = {
  title: "Spanboard",
  description:
    "Dispatch calendar for a server maintenance crew. Log calls, place engineer visits, and see who is over capacity.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${heading.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground">
        <Suspense fallback={<div className="min-h-screen bg-background" />}>
          <TooltipProvider>
            <DeskProvider>{children}</DeskProvider>
          </TooltipProvider>
          <Toaster position="top-center" duration={2500} />
        </Suspense>
      </body>
    </html>
  );
}
