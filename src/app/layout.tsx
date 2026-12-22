import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Sidebar } from "@/components/shell/sidebar";
import "./globals.css";
// Component stylesheets load with the shell, so links that prefetch another
// route never leave a preloaded stylesheet unused.
import "@/library/review-queue-bar/review-queue-bar.css";
import "@/library/annotation-player/annotation-player.css";
import "@/library/label-timeline/label-timeline.css";
import "@/library/review-decision/review-decision.css";
import "@/library/guideline-card/guideline-card.css";
import "@/library/agreement-meter/agreement-meter.css";
import "@/library/licence-record/licence-record.css";
import "@/library/transformation-trail/transformation-trail.css";
import "@/library/access-ledger/access-ledger.css";
import "@/library/evidence-pack/evidence-pack.css";
import "@/library/model-placement/model-placement.css";
import "@/library/trust-check/trust-check.css";
import "@/library/traffic-split/traffic-split.css";
import "@/library/live-logs/live-logs.css";
import "@/library/sign-on-policy/sign-on-policy.css";
import "@/library/role-matrix/role-matrix.css";
import "@/library/residency-map/residency-map.css";
import "@/library/key-custody/key-custody.css";
import "@/library/certification-shelf/certification-shelf.css";
import "@/library/audit-export/audit-export.css";
import "@/library/spend-forecast/spend-forecast.css";
import "@/library/spend-limit/spend-limit.css";
import "@/library/cost-breakdown/cost-breakdown.css";
import "@/library/spend-alerts/spend-alerts.css";
import "@/library/run-controls/run-controls.css";
import "@/library/run-steps/run-steps.css";
import "@/library/step-reasoning/step-reasoning.css";
import "@/library/run-meter/run-meter.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Fluidesigns UI", template: "%s · Fluidesigns UI" },
  description: "The Fluidesigns AI screen library: the product screens AI companies need, ready to customise and export.",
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
