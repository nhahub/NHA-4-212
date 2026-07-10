import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Rossmann AI — Sales Forecasting Platform",
  description:
    "AI-powered sales forecasting for Rossmann stores. Predict daily revenue with 96.9% accuracy using LightGBM machine learning.",
  keywords: ["sales forecasting", "AI", "machine learning", "LightGBM", "Rossmann"],
  openGraph: {
    title: "Rossmann AI Sales Forecasting",
    description: "Predict store sales with 96.9% accuracy",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`} suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
