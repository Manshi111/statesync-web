import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "StateSync Pro — Websites That Resume Themselves | SNH '26",
  description: "Autonomous, zero-latency state continuity engine. Recovers unsaved forms, UI viewports, SQL drafts, and workflow states across tab crashes and devices using RFC 6902 deltas.",
  keywords: ["StateSync", "SNH26", "SpectoV", "State Continuity", "IndexedDB", "RFC6902", "Next.js"],
  authors: [{ name: "StateSync Engineering" }],
  openGraph: {
    title: "StateSync Pro — Autonomous State Continuity",
    description: "Websites that resume themselves across tab crashes, reloads, and cross-device handoffs.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚡</text></svg>" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-slate-950 text-slate-100 min-h-screen`}
      >
        {children}
      </body>
    </html>
  );
}