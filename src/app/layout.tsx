import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Pinyon_Script } from "next/font/google";
import "./globals.css";

// The script: the title, and the letter's greeting and signature.
const script = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-script",
  display: "swap",
});

// Everything else: captions, notes, the letter, the controls.
const text = Cormorant_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-text",
  display: "swap",
});

export const metadata: Metadata = {
  title: "For you",
  description: "I picked these for you.",
  robots: { index: false, follow: false }, // a private gift, not a page to be found
};

export const viewport: Viewport = {
  themeColor: "#050507",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${script.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
