import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Flowzen — Business Development CRM",
  description: "A focused workspace for managing leads, accounts, projects and client relationships.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
