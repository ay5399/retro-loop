import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RetroLoop — 問い返すAIふりかえり",
  description:
    "付箋の整理で終わらせない。問い返して、改善案を具体的な行動にするAIふりかえりツール RetroLoop。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
