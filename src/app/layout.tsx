import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Binus Sport",
  description:
    "Reserve courts and join active campus sports sessions at BINUS University @Malang Multipurpose Hall.",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#0091D7]/15 selection:text-[#0F172A]">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
