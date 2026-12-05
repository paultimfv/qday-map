import type { Metadata, Viewport } from "next";
import { Newsreader, IBM_Plex_Sans_Condensed } from "next/font/google";
import "./globals.css";

const newsreader = Newsreader({ variable: "--font-newsreader", subsets: ["latin"], style: ["normal", "italic"], weight: ["400", "500", "600"] });
const plex = IBM_Plex_Sans_Condensed({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://qday-map.vercel.app"),
  title: { default: "Q-Day Map: where crypto stands on post-quantum", template: "%s · Q-Day Map" },
  description: "Who is exposed, who is ready, and what changed: a sourced map of post-quantum readiness across chains, stablecoins and custodians.",
  openGraph: { type: "website", siteName: "Q-Day Map" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#edf0f2" }, { media: "(prefers-color-scheme: dark)", color: "#0f1720" }],
};

const themeScript = `try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${newsreader.variable} ${plex.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
