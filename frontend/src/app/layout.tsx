import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "유튜브 실시간 판매 도우미",
  description: "라이브 방송 판매·채팅·매출·라벨·거래 명세서 통합 운영 대시보드",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
