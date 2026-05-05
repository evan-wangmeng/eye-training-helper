import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "眼睛训练助手 | 三焦点晶体术后视力强化",
  description: "科学的三焦点晶体手术后眼部康复训练，含三距离聚焦练习和户外散步计时",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className="h-full">
      <body className="min-h-full flex flex-col bg-[#080c14] text-white overflow-x-hidden">{children}</body>
    </html>
  );
}
