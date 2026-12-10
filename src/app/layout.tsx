import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

const geistSans = GeistSans;
const geistMono = GeistMono;

const title = "Other You: meet the you that never sold";
const description =
  "Three versions of you race through your real Solana trade history. Powered by CoinGecko.";

export const metadata: Metadata = {
  metadataBase: new URL("https://otheryou.vercel.app"),
  title,
  description,
  applicationName: "Other You",
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Other You",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0d0d0c",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
