import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "GRE DB 대시보드",
  description: "GRE DB 로그인 및 차트 대시보드",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>
        {/* MapdCon (Thrift) - copied from the provided project */}
        <Script src="/vendor/browser-connector.js" strategy="beforeInteractive" />
        {/* Patch: make MapdCon send Thrift calls to /api/thrift */}
        <Script src="/vendor/mapdcon-patch.js" strategy="beforeInteractive" />
        {children}
      </body>
    </html>
  );
}
