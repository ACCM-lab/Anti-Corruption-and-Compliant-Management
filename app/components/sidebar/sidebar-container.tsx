"use client";
import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import VerticalNavigation from "@/app/components/sidebar/vertical-navigation";
import { useIsMobile, useIsSmallMobile } from "@/app/hooks/use-mobile";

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
  const isSmallMobile = useIsSmallMobile();
  const [collapsed, setCollapsed] = useState(true); // Default to collapsed on mobile
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // On desktop, sidebar is always expanded by default
  useEffect(() => {
    if (!isMobile) {
      setCollapsed(false);
    } else {
      setCollapsed(true);
    }
  }, [isMobile]);

  // Listen for mobile menu toggle from header
  useEffect(() => {
    const handleMobileMenuToggle = (e: CustomEvent) => {
      setCollapsed(!e.detail.collapsed);
    };
    window.addEventListener('mobile-menu-toggle', handleMobileMenuToggle as EventListener);
    return () => {
      window.removeEventListener('mobile-menu-toggle', handleMobileMenuToggle as EventListener);
    };
  }, [collapsed]);

  if (!mounted) return null;

  const toggleCollapse = () => {
    setCollapsed(!collapsed);
    window.dispatchEvent(new CustomEvent('sidebar-toggle', { detail: { collapsed: !collapsed } }));
  };

  // Close sidebar when clicking outside on mobile
  const handleBackdropClick = () => {
    if (isMobile) {
      setCollapsed(true);
      window.dispatchEvent(new CustomEvent('mobile-menu-toggle', { detail: { collapsed: true } }));
    }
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
          width: isMobile ? 0 : 50,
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
    <>
      {/* Backdrop overlay for mobile */}
      {isMobile && !collapsed && (
        <div
          onClick={handleBackdropClick}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 39,
          }}
        />
      )}
      <div
        style={{
          width: isSmallMobile ? 260 : 280,
          flexShrink: 0,
          transition: "width 0.3s ease",
          display: 'flex',
          flexDirection: 'column',
          height: isMobile ? `calc(100vh - ${isSmallMobile ? 56 : 64}px)` : '100vh',
          position: isMobile ? 'fixed' : 'relative',
          zIndex: isMobile ? 40 : 'auto',
          left: isMobile ? 0 : 'auto',
          top: isMobile ? (isSmallMobile ? 56 : 64) : 'auto',
          bottom: isMobile ? 0 : 'auto',
        }}
      >
        <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
          <VerticalNavigation />
        </div>
      </div>
    </>
  );
}
