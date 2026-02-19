import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PharmaGuard — Pharmacogenomic Risk Prediction",
  description: "AI-powered pharmacogenomic risk analysis aligned with CPIC guidelines",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
