"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useIsMobile } from "@/app/hooks/use-mobile";
import { getCurrentUserPrimaryRole } from "@/app/lib/auth";

interface MobileBackButtonProps {
  fallbackPath?: string;
  className?: string;
}

export function MobileBackButton({ fallbackPath, className = "" }: MobileBackButtonProps) {
  const router = useRouter();
  const isMobile = useIsMobile();

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      // Determine role-based fallback path
      const role = getCurrentUserPrimaryRole();
      let roleFallback = "/";
      
      if (role === "admin") {
        roleFallback = "/dashboard/admin";
      } else if (role === "commissioner") {
        roleFallback = "/dashboard/Commissioner";
      } else if (role === "feedback_complaint_manager") {
        roleFallback = "/dashboard/feedback-complaint-manager";
      } else if (role === "feedback_complaint_officer" || role === "manager" || role === "department_head" || role === "employee") {
        roleFallback = "/dashboard/end-user";
      } else if (role === "ethics_anti_corruption" || role === "ethics_officer") {
        roleFallback = "/dashboard/ethics-anti-corruption";
      } else if (role === "administrative_complaints_team") {
        roleFallback = "/dashboard/administrative-complaints";
      }
      
      router.push(fallbackPath || roleFallback);
    }
  };

  if (!isMobile) return null;

  return (
    <button
      onClick={handleBack}
      className={className}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        background: "rgba(255, 255, 255, 0.1)",
        border: "1px solid rgba(255, 255, 255, 0.2)",
        borderRadius: "8px",
        padding: "8px 12px",
        cursor: "pointer",
        color: "white",
        fontSize: "14px",
        fontWeight: 500,
        transition: "all 0.2s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "rgba(255, 255, 255, 0.2)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)";
      }}
    >
      <ArrowLeft size={18} />
      <span>Back</span>
    </button>
  );
}
