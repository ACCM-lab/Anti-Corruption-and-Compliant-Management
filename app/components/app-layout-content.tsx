"use client"

import React from "react"
import { usePathname } from "next/navigation"
import Footer from "@/app/components/footer"
import AppHeader from "@/app/components/app-header"
import SidebarContainer from "@/app/components/sidebar/sidebar-container"

// Paths that should not show header/sidebar/footer
const EXCLUDED_PATHS = [
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/secret-code',
  '/guest-complaint',
  '/guest-feedback',
  '/guest-anticorruption',
  '/track-complaint',
  '/track-feedback',
]

export default function AppLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  const isExcluded = EXCLUDED_PATHS.some(
    (path) => pathname === path || pathname?.startsWith(path + '/')
  )

  // On excluded paths (login, register, guest pages), render only the page content
  // without header, sidebar, or footer to prevent any flash of layout chrome.
  if (isExcluded) {
    return (
      <div className="flex flex-col h-screen overflow-hidden" style={{ gap: 0 }}>
        <main
          className="flex-1 overflow-y-auto bg-transparent"
          style={{ paddingTop: '8px' }}
        >
          {children}
        </main>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ gap: 0 }}>
      <div className="shrink-0 z-50" style={{ margin: 0, padding: 0 }}>
        <AppHeader />
      </div>
      <div
        className="flex flex-1 overflow-hidden"
        style={{ gap: 0, margin: 0, padding: 0 }}
      >
        <SidebarContainer />
        <main
          className="flex-1 overflow-y-auto bg-transparent"
          style={{ paddingTop: '8px' }}
        >
          {children}
        </main>
      </div>
      <div className="shrink-0 z-50 hidden md:block">
        <Footer />
      </div>
    </div>
  )
}
