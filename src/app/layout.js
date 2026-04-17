import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AuthSessionProvider from "../components/SessionProvider";
import { AuthProvider } from "../hooks/useAuth";
import { FirebaseNotificationProvider } from "../components/FirebaseNotificationProvider";
import "../lib/startup.js"; // Initialize cleanup service

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "PadhaQ Scan Notes to MCQ - AI MCQ Maker & Quiz Generator for SSC, Railway, BPSC, NEET, JEE",
  description: "PadhaQ Scan Notes to MCQ is your AI-powered study partner. Convert notes, PDFs into MCQs instantly. Perfect for SSC, Railway, Bihar Police, BPSC, NEET, JEE, Banking exams. AI MCQ Maker & Quiz Generator.",
  keywords: "AI MCQ Maker, Quiz Generator, SSC Exam, Railway Exam, Bihar Police, BPSC, NEET, JEE, Banking Exam, Scan Notes to MCQ, Competitive Exams, Practice Tests, Mock Tests, AI Study Partner",
  openGraph: {
    title: "PadhaQ Scan Notes to MCQ - AI MCQ Maker & Quiz Generator",
    description: "Convert notes to MCQs instantly with AI. Perfect for SSC, Railway, BPSC, NEET, JEE exams.",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "PadhaQ Scan Notes to MCQ - AI MCQ Maker",
    description: "AI-powered MCQ generator for competitive exams. Scan notes, get instant quizzes!",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "https://padhaq.com",
  },
};

export default function RootLayout({ children }) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "PadhaQ Scan Notes to MCQ",
    "description": "AI-powered MCQ maker and quiz generator for competitive exams. Convert notes, PDFs into MCQs instantly.",
    "applicationCategory": "EducationalApplication",
    "operatingSystem": "Android, iOS, Web",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "INR"
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "4.8",
      "ratingCount": "1000"
    },
    "author": {
      "@type": "Organization",
      "name": "Wizzyweb Pvt. Ltd."
    }
  };

  return (
    <html lang="en">
      <head>
      {process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? (
        <meta
          name="google-site-verification"
          content={process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION}
        />
      ) : null}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData),
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthSessionProvider>
          <AuthProvider>
            <FirebaseNotificationProvider>
              {children}
            </FirebaseNotificationProvider>
          </AuthProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
