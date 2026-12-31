import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteFrame } from "@/components/shell/site-frame";
import "./globals.css";
// Component stylesheets load with the shell, so links that prefetch another
// route never leave a preloaded stylesheet unused.
import "@/library/video-annotation/video-annotation.css";
import "@/library/label-timeline/label-timeline.css";
import "@/library/agreement-meter/agreement-meter.css";
import "@/library/transformation-trail/transformation-trail.css";
import "@/library/dataset-table/dataset-table.css";
import "@/library/data-table/data-table.css";
import "@/library/audit-log/audit-log.css";
import "@/library/deployment-console/deployment-console.css";
import "@/library/model-catalog/model-catalog.css";
import "@/library/model-playground/model-playground.css";
import "@/library/access-table/access-table.css";
import "@/library/sign-in-rules/sign-in-rules.css";
import "@/library/usage-cost/usage-cost.css";
import "@/library/chat-interface/chat-interface.css";
import "@/library/document-review-grid/document-review-grid.css";
import "@/library/agent-builder/agent-builder.css";
import "@/library/agent-run/agent-run.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Fluidesigns UI", template: "%s · Fluidesigns UI" },
  description: "React components for labelling data and checking the labels, ready to customise and copy.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-dvh">
        <SiteFrame>{children}</SiteFrame>
      </body>
    </html>
  );
}
