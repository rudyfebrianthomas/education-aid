import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = "https://education-aid.vercel.app";
const siteTitle = "EduAid — Student Financial Aid Assessment System";
const siteDescription =
  "Automated application intake, document validation, and pre-survey scoring for school financial aid programs.";
const previewImageUrl = `${siteUrl}/preview.webp`;
const previewImageAlt = "EduAid Student Financial Aid Assessment Dashboard";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "EduAid",
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: previewImageUrl,
        width: 1200,
        height: 630,
        alt: previewImageAlt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: previewImageUrl,
        alt: previewImageAlt,
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
