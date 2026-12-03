import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MMCL Safety Challan Portal",
  description: "Workplace safety warnings and challan register for MMCL.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
