import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "치킨 클리커 🍗",
  description: "치킨 튀기고, 돈 벌고, 치킨 제국을 건설하라!",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
