"use client";

import type React from "react";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Navbar from "./navbar";
import Footer from "./footer";
export default function LayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // Scroll to top on route change — overrides CSS scroll-behavior: smooth
  // to ensure instant scroll-to-top on navigation
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  const isDashboard = pathname?.startsWith("/dashboard");
  const isAdmin = pathname?.startsWith("/admin");
  const isPreviewAuth = pathname?.startsWith("/preview-auth");
  // Note: /documentation was removed — docs pipeline is disabled (see DOCS_PIPELINE.md)
  const showNavAndFooter = !isDashboard && !isAdmin && !isPreviewAuth;

  return (
    <>
      {showNavAndFooter && <Navbar />}
      {/* <GridVertical /> */}
      <div id="main-content">{children}</div>
      {showNavAndFooter && <Footer />}
    </>
  );
}
