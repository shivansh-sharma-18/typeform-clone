import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { ToastProvider } from "@/components/common/toast-provider";
import { AppearanceProvider } from "@/components/providers/appearance-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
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

const THEME_INIT_SCRIPT = `(function(){try{var p=window.location.pathname||'';if(/^\\/forms\\/[^/]+\\/?$/.test(p))return;var m=localStorage.getItem('tf-appearance-mode');var d=m==='dark'||(m==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${geistMono.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-primary font-sans antialiased selection:bg-action selection:text-action-fg">
        <AppearanceProvider>
          <AuthProvider>
            <FormsProvider>{children}</FormsProvider>
          </AuthProvider>
          <ToastProvider />
        </AppearanceProvider>
      </body>
    </html>
  );
}
