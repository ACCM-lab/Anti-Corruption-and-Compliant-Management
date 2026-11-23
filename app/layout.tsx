import React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import "./globals.css"
import { LocalizationProvider } from "@/app/hooks/use-localization"
import { ToastProvider } from "@/app/components/toast-provider"
import ToastView from "@/app/components/toast-view"
import { QueryClientProvider } from "./components/query-client-provider"
import AppLayoutContent from "@/app/components/app-layout-content"

export const metadata: Metadata = {
  title: "ACCMS",
  icons: {
    icon: "/gallery/cc.png",
  },
}

export default function RootLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        className={`font-sans min-h-screen flex flex-col ${GeistSans.variable} ${GeistMono.variable}`}
        style={{ margin: 0, padding: 0, overflow: 'hidden' }}
      >
        <LocalizationProvider>
          <QueryClientProvider>
            <ToastProvider>
              <AppLayoutContent>{children}</AppLayoutContent>
              <ToastView />
            </ToastProvider>
          </QueryClientProvider>
        </LocalizationProvider>
      </body>
    </html>
  )
}
