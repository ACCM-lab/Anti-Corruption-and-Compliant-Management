"use client";
import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import VerticalNavigation from "@/app/components/sidebar/vertical-navigation";
import { useIsMobile } from "@/app/hooks/use-mobile";

export default function SidebarContainer() {
  const pathname = usePathname();
  const onAuthPages =
    pathname === "/login" || pathname?.startsWith("/login/") ||
    pathname === "/register" || pathname?.startsWith("/register/") ||
    pathname === "/forgot-password" || pathname?.startsWith("/forgot-password/");
  const onAboutPage = pathname === "/about" || pathname?.startsWith("/about/");
  const onGuestPages =
    pathname?.startsWith("/guest-feedback") ||
    pathname?.startsWith("/guest-anticorruption") ||
    pathname?.startsWith("/track-complaint") ||
    pathname?.startsWith("/track-feedback") ||
    pathname?.startsWith("/guest-complaint");

  const isMobile = useIsMobile();
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Listen for mobile menu toggle from header
  useEffect(() => {
    const handleMobileMenuToggle = (e: CustomEvent) => {
      setCollapsed(e.detail.collapsed);
    };
    window.addEventListener('mobile-menu-toggle', handleMobileMenuToggle as EventListener);
    return () => {
      window.removeEventListener('mobile-menu-toggle', handleMobileMenuToggle as EventListener);
    };
  }, []);

  if (!mounted) return null;

  const toggleCollapse = () => {
    setCollapsed(!collapsed);
    window.dispatchEvent(new CustomEvent('sidebar-toggle', { detail: { collapsed: !collapsed } }));
  };

  // Currently we always show the main sidebar (except auth/about/guest pages), even on mobile,
  // so that header, sidebar, and workspace are visible together.
  if (onAuthPages || onAboutPage || onGuestPages) return null;

  // On mobile, sidebar is hidden by default and shown when not collapsed
  if (isMobile && collapsed) return null;

  if (collapsed) {
    return (
      <div
        style={{
          width: 50,
          flexShrink: 0,
          transition: "width 0.3s ease",
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
        }}
      >
      </div>
    );
  }

  return (
    <div
      style={{
        width: isMobile ? '100%' : 280,
        flexShrink: 0,
        transition: "width 0.3s ease",
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: isMobile ? 'fixed' : 'relative',
        zIndex: isMobile ? 40 : 'auto',
        left: isMobile ? 0 : 'auto',
        top: isMobile ? 78 : 'auto',
        bottom: isMobile ? 0 : 'auto',
      }}
    >
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        <VerticalNavigation />
      </div>
    </div>
  );
}
