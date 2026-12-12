import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { ToastProvider } from "@/components/common/toast-provider";
import { FormsProvider } from "@/components/providers/forms-provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Typeform — Workspace",
  description: "Editorial form builder and workspace dashboard.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-background text-primary font-sans antialiased selection:bg-[#262627] selection:text-white">
        <FormsProvider>{children}</FormsProvider>
        <ToastProvider />
      </body>
    </html>
  );
}
