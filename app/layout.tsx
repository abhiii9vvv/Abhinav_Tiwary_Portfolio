import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import localFont from "next/font/local";
import { profile } from "@/content/profile";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { RevealObserver } from "@/components/Reveal";
import { Interactions } from "@/components/Interactions";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Tivi } from "@/components/Tivi";
import { CommandPalette } from "@/components/overlays/CommandPalette";
import { themeBootScript } from "@/lib/theme";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const OG_TITLE = `${profile.name} | ${profile.role}`;
const OG_DESCRIPTION =
  "Abhinav Tiwary, full-stack and cloud engineer in Delhi NCR. Former TechOps Intern at Paytm, working on Linux, AWS, and full-stack systems. Projects and experience.";

// Body and interface text: a geometric sans that sits well under Redound's caps.
const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

// Redound (Huntype Studio) for display type only: caps, one weight.
// Free for personal use; a commercial licence is needed for any paid work.
const redound = localFont({
  src: "./fonts/redound-regular.ttf",
  variable: "--font-display",
  // One weight, declared as a range so bolder fallback digits don't fake-bold the letters.
  weight: "400 700",
  // The file's digits and punctuation are blank glyphs, so use it for letters and
  // spaces only. Everything else falls through to Manrope.
  declarations: [{ prop: "unicode-range", value: "U+20, U+41-5A, U+61-7A" }],
  adjustFontFallback: false,
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ecf0f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1634" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: OG_TITLE,
    template: `%s | ${profile.name}`,
  },
  description: OG_DESCRIPTION,
  keywords: [
    "Abhinav Tiwary",
    "Abhinav Tiwary portfolio",
    "Abhinav Tiwary developer",
    "abhiii9vvv",
    "Cloud Engineer",
    "Linux Engineer",
    "DevOps",
    "AWS",
    "Full-Stack Developer",
    "Next.js Developer",
    "React Developer",
    "Node.js Developer",
    "TypeScript",
    "Generative AI",
    "AI Agents",
    "Web Developer Portfolio",
    "Sharda University",
    "Delhi NCR",
  ],
  authors: [{ name: profile.name, url: profile.github }],
  creator: profile.name,
  publisher: profile.name,
  openGraph: {
    title: OG_TITLE,
    description: OG_DESCRIPTION,
    url: SITE_URL,
    siteName: `${profile.name}, Portfolio`,
    images: [{ url: "/social/og-image.png", width: 1200, height: 630, alt: `${profile.name}, ${profile.role}` }],
    locale: "en_IN",
    type: "profile",
    firstName: "Abhinav",
    lastName: "Tiwary",
    username: "abhiii9vvv",
  },
  twitter: {
    card: "summary_large_image",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
    images: ["/social/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: SITE_URL,
  },
  applicationName: profile.name,
  category: "technology",
  formatDetection: { telephone: false },
  verification: {
    // Set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION to the token from Google Search Console.
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${manrope.variable} ${redound.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-[100dvh]">
        <Nav />
        <main id="main-content">{children}</main>
        <Footer />
        <CommandPalette />
        <RevealObserver />
        <Interactions />
        <SmoothScroll />
        <Tivi />
      </body>
    </html>
  );
}
