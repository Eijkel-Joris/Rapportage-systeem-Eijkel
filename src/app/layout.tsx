import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Eijkelboom", template: "%s · Eijkelboom" },
  description: "Projectregistratie en rapportage voor groenaanleg en -onderhoud",
};

export const viewport: Viewport = {
  themeColor: "#2f6b2f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="nl" className="h-full">
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
