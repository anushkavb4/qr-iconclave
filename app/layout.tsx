import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Iconclave Registration",
  description: "External participant registration for Iconclave",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
