import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Hoos Free?",
  description:
    "Text it your schedule. It finds the time. A group scheduler for UVA students.",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
