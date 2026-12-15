import type { Metadata } from "next";
import { IBM_Plex_Mono, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const cwidSerif = Newsreader({
  variable: "--font-cwid-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const cwidSans = Plus_Jakarta_Sans({
  variable: "--font-cwid-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const cwidMono = IBM_Plex_Mono({
  variable: "--font-cwid-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "CWID — Creative Work & Identity Database",
    template: "%s | CWID",
  },
  description:
    "Your work. Your identity. A professional network and work-credit infrastructure built around actual projects, collaborations, and verifiable craft.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cwidSerif.variable} ${cwidSans.variable} ${cwidMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
