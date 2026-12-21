import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Sidebar } from "@/components/shell/sidebar";
import "./globals.css";
// Component and page stylesheets load with the shell, so links that prefetch
// another route never leave a preloaded stylesheet unused.
import "@/library/button/button.css";
import "@/library/chart/chart.css";
import "@/library/checkbox/checkbox.css";
import "@/library/data-table/data-table.css";
import "@/library/link/link.css";
import "@/library/metric-card/metric-card.css";
import "@/library/modal/modal.css";
import "@/library/pagination/pagination.css";
import "@/library/search/search.css";
import "@/library/text/text.css";
import "@/templates/dashboard/dashboard.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Fluidesigns UI", template: "%s · Fluidesigns UI" },
  description: "The Fluidesigns component library: explore, customise and export production-ready UI components.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-dvh">
        <div className="flex min-h-dvh flex-col lg:flex-row">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        </div>
      </body>
    </html>
  );
}
