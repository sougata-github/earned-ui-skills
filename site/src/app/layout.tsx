import type { Metadata, Viewport } from "next"
import { Onest } from "next/font/google"

import "./globals.css"
import { SITE_NAME, SITE_SEO_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/site"

const onest = Onest({ subsets: ["latin"], variable: "--font-onest", display: "swap" })

// A page's own metadata fills in the rest (lib/seo.ts). This is what every
// page shares.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_SEO_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  // The mark follows the browser's theme: the dark tile on a light browser,
  // the light tile on a dark one. PNGs for what cannot draw an SVG icon.
  icons: {
    icon: [
      { url: "/icon-for-light.svg", type: "image/svg+xml", media: "(prefers-color-scheme: light)" },
      { url: "/icon-for-dark.svg", type: "image/svg+xml", media: "(prefers-color-scheme: dark)" },
      { url: "/icon-for-light.png", type: "image/png", sizes: "96x96", media: "(prefers-color-scheme: light)" },
      { url: "/icon-for-dark.png", type: "image/png", sizes: "96x96", media: "(prefers-color-scheme: dark)" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180" }],
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f8f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c0f" },
  ],
}

// Before the first paint: the saved theme, else the system's. A demo can
// also be told its theme and mode in its address (?dark, ?light, ?still,
// ?embed), and follows the page around it when the theme is switched there.
// D switches the theme on every page, demos included (not while typing, not
// with a modifier), and remembers it like the toggle in the header.
const BOOT = `(function(){try{var d=document.documentElement,q=new URLSearchParams(location.search),t=localStorage.getItem("theme");var dark=q.has("dark")?true:q.has("light")?false:t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;d.classList.toggle("dark",dark);if(q.has("still"))d.classList.add("still");if(q.has("embed"))d.classList.add("embed");addEventListener("storage",function(e){if(e.key==="theme"&&e.newValue)d.classList.toggle("dark",e.newValue==="dark")});addEventListener("keydown",function(e){if(e.key!=="d"&&e.key!=="D")return;if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;var t=e.target;if(t&&t.closest&&t.closest("input,textarea,select,[contenteditable]"))return;var n=!d.classList.contains("dark");d.classList.toggle("dark",n);try{localStorage.setItem("theme",n?"dark":"light")}catch(x){}})}catch(e){}})()`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-scroll-behavior: Next 16 turns the smooth scroll off during a
    // route change only when this is set. Without it, going back animates
    // the restored scroll, and the page seems to scroll down by itself.
    <html lang="en" className={onest.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=general-sans@500,600&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
