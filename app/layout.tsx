import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import TabNav from "@/components/TabNav";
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
  title: "Anakin's A/B Test Tool",
  description: "표본 수 계산, 검정력 역계산, 카이제곱 검정을 한곳에서.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 pt-4">
            <div className="mb-2 flex items-baseline gap-2">
              <span className="text-xl font-bold tracking-tight">Anakin&apos;s A/B Test Tool</span>
              <span className="text-xs text-muted">전환율 실험 설계와 판정</span>
            </div>
            <TabNav />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        <footer className="mx-auto w-full max-w-6xl px-4 pb-6 text-xs text-muted">
          모든 계산은 브라우저에서 수행되며 입력값은 서버로 전송되지 않습니다.
        </footer>
      </body>
    </html>
  );
}
