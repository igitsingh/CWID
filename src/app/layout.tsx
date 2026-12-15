import type { Metadata } from "next";
import { IBM_Plex_Mono, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { AuthSessionProvider } from "@/components/auth/AuthSessionProvider";
import { ThemePaletteSwitcher } from "@/components/ui/ThemePaletteSwitcher";
import "./globals.css";

const wipSerif = Newsreader({
  variable: "--font-wip-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const wipSans = Plus_Jakarta_Sans({
  variable: "--font-wip-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const wipMono = IBM_Plex_Mono({
  variable: "--font-wip-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://cwid-five.vercel.app");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "WIP — Work In Progress.",
    template: "%s | WIP",
  },
  description:
    "Your work. Your people. Your story. A professional network built around work, not popularity.",
  applicationName: "WIP",
  openGraph: {
    type: "website",
    siteName: "WIP — Work In Progress.",
    title: "WIP — Work In Progress.",
    description:
      "Your work. Your people. Your story. A professional network built around work, not popularity.",
  },
  twitter: {
    card: "summary_large_image",
    title: "WIP — Work In Progress.",
    description:
      "Your work. Your people. Your story. A professional network built around work, not popularity.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${wipSerif.variable} ${wipSans.variable} ${wipMono.variable}`}
    >
      <body>
        <AuthSessionProvider>
          {children}
          <ThemePaletteSwitcher />
        </AuthSessionProvider>
      </body>
    </html>
  );
}
