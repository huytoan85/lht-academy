import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LHT ACADEMY | Học Đúng Cách – Làm Chủ Tương Lai",
    template: "%s | LHT ACADEMY",
  },
  description:
    "Học viện đào tạo trực tuyến chuyên sâu về Trí tuệ nhân tạo (AI), Sáng tạo nội dung (Media), Tài chính (Finance) và Bảo hiểm (Insurance) bởi giảng viên Lê Huy Toàn.",
  keywords: [
    "LHT ACADEMY",
    "LHT ACADEMY",
    "Học AI thực chiến",
    "Media Academy",
    "Tài chính cá nhân",
    "Đào tạo bảo hiểm",
    "Lê Huy Toàn",
  ],
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "LHT ACADEMY",
    title: "LHT ACADEMY | Học Đúng Cách – Làm Chủ Tương Lai",
    description:
      "Nền tảng đào tạo trực tuyến chuyên sâu về AI, Sáng tạo nội dung, Tài chính và Bảo hiểm.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="min-h-screen flex flex-col bg-[#F4F7FB] text-[#07172B]">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
