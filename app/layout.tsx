import type React from "react"
import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import { GoogleAnalytics } from "@next/third-parties/google"
import { ThemeProvider } from "@/components/theme-provider"
import { MenuDataProvider } from "@/components/menu-data-provider"
import { SessionProvider } from "next-auth/react"

import { Toaster } from "@/components/ui/sonner"
import { OnboardingModal } from "@/components/onboarding-modal"
import { SquircleProvider } from "@/components/squircle-provider"
import { socialMetadata } from "@/lib/seo"
import {
  CONTACT_EMAIL,
  REPO_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
  UPSTREAM_URL,
} from "@/lib/site"
import "./globals.css"

const allo = localFont({
  src: "./fonts/Allo.woff2",
  variable: "--font-allo",
  weight: "400 500",
  display: "swap",
})

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_TITLE,
  generator: "umutcandev",
  authors: [{ name: "umutcandev", url: REPO_URL }],
  ...socialMetadata({ title: SITE_TITLE, description: SITE_DESCRIPTION }),
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "@id": `${SITE_URL}/#app`,
  name: SITE_TITLE,
  alternateName: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "LifestyleApplication",
  operatingSystem: "Web",
  browserRequirements: "JavaScript önerilir; menü içeriği JavaScript olmadan da sunulur.",
  inLanguage: "tr-TR",
  isAccessibleForFree: true,
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "TRY",
  },
  author: {
    "@type": "Person",
    name: "umutcandev",
    url: REPO_URL,
  },
  publisher: {
    "@type": "Organization",
    "@id": `${SITE_URL}/#publisher`,
    name: SITE_NAME,
    url: SITE_URL,
    description: "Çukurova Üniversitesi yemekhane menüsünü yayımlayan bağımsız, açık kaynak öğrenci projesi.",
    email: CONTACT_EMAIL,
    sameAs: [REPO_URL],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: CONTACT_EMAIL,
      url: `${REPO_URL}/issues`,
      availableLanguage: ["tr", "Turkish"],
    },
  },
  sameAs: [REPO_URL],
  about: {
    "@type": "CollegeOrUniversity",
    name: "Çukurova Üniversitesi",
    url: "https://www.cukurova.edu.tr/",
  },
  isBasedOn: UPSTREAM_URL,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body className={`${allo.variable} font-sans antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SessionProvider>
            <MenuDataProvider>
              {children}
              <OnboardingModal />
            </MenuDataProvider>
            <Toaster />
            <SquircleProvider />
          </SessionProvider>
          {process.env.NEXT_PUBLIC_GA_ID && (
            <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
          )}
        </ThemeProvider>
      </body>
    </html>
  )
}
