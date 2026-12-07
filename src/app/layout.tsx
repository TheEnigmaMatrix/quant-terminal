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
  title: "QUANT TERMINAL // WHOOP Performance OS",
  description:
    "Local-first Quant & Competitive Programming Performance Tracker inspired by WHOOP — IIT Jodhpur 2026–2028 Roadmap.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#07090C] text-[#F4F7FA] selection:bg-[#00A8FF]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
