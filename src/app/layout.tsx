import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import Navbar from "@/components/layout/Navbar"
import { Toaster } from "sonner"
import AuthSessionProvider from "@/components/providers/SessionProvider"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

export const metadata: Metadata = {
  title: "SmartPrep | Automated Question Paper Generator",
  description: "Automate question paper creation, manage examination workflows, and track student performance for Punjab University affiliated colleges.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${inter.variable}`}>
      <body className="min-h-screen bg-slate-50 antialiased">
        <AuthSessionProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{
              style: {
                borderRadius: "10px",
                border: "1px solid #E2E8F0",
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
              },
              duration: 3000,
            }}
          />
        </AuthSessionProvider>
      </body>
    </html>
  )
}
