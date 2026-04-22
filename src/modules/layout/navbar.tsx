"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/shared/components/ui/button";
import { usePathname } from "next/navigation";
import { useDashboardLink } from "@/shared/hooks/use-dashboard-link";
import { useEffect, useState, useRef, Suspense } from "react";
import { useAnnouncementBar } from "@/shared/hooks/use-header-offset";
import { useAuth } from "@/shared/lib/supabase/auth-context";
import AnnouncementBar from "@/shared/components/announcement-bar/announcement-bar";
import AnnouncementBarSkeleton from "@/shared/components/announcement-bar/announcement-bar-skeleton";
import GithubLink from "@/shared/components/github-link/github-link";
import { Navigation } from "./navigation-menu/navigation-menu";

const routes = [
  { href: "/", label: "Home" },
  { href: "https://nixtla.io/docs", label: "Developers" },
  { href: "/industries", label: "Use Cases" },
  { href: "/success-stories", label: "Customers" },
  { href: "/blog", label: "Blog" },
  { href: "/company", label: "Company" },
];

const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const dashboardLink = useDashboardLink();
  const { session, loading: authLoading } = useAuth();
  const isLoggedIn = !authLoading && !!session;

  useEffect(() => {
    if (authLoading) return;
    if (session) {
      document.cookie = `nixtla-auth=1; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax; Secure`;
    } else {
      document.cookie = "nixtla-auth=; path=/; max-age=0";
    }
  }, [authLoading, session]);

  const { dismissed: barDismissed, onDismiss } = useAnnouncementBar();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleDismiss = () => {
    onDismiss();
    // Wait for the slide-out animation (300ms) then shrink --header-offset
    setTimeout(() => {
      if (navRef.current) {
        const h = navRef.current.getBoundingClientRect().height;
        document.documentElement.style.setProperty("--header-offset", `${h}px`);
      }
    }, 300);
  };

  return (
    <>
      <Suspense fallback={barDismissed ? null : <AnnouncementBarSkeleton />}>
        <AnnouncementBar dismissed={barDismissed} onDismiss={handleDismiss} />
      </Suspense>
      <nav
        ref={navRef}
        className="fixed left-0 top-12 w-full z-50 md:top-8 xl:top-8 bg-canvas inner-padding transition-[top] duration-300 ease"
        style={{ top: barDismissed ? 0 : undefined }}
      >
        <div className="flex h-full items-center py-3 relative w-full border-b">
          {/* Left: Logo */}
          <Link
            className="flex items-center shrink-0"
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            data-track-event="nav_link_clicked"
            data-track-label="logo"
            data-track-section="navbar"
          >
            <Image
              src="/img/logo/full-white.svg"
              alt="nixtla logo"
              className="invert dark:invert-0"
              width={0}
              height={0}
              style={{ width: "auto", height: "auto" }}
            />
          </Link>

          {/* Center: Links */}
          <div className="hidden items-center justify-center w-full lg:flex">
            <Navigation />
          </div>

          {/* Right: Buttons */}
          <div className="gap-2 hidden items-center justify-center ml-auto lg:flex">
            <GithubLink />
            <Link
              href={isLoggedIn ? "/dashboard" : dashboardLink}
              className="flex items-center"
              data-track-event="cta_click"
              data-track-label={
                isLoggedIn ? "nav_dashboard_desktop" : "nav_free_trial_desktop"
              }
              data-track-section="navbar"
            >
              <Button
                variant="primary"
                aria-label={isLoggedIn ? "Go to dashboard" : "Start free trial"}
              >
                {isLoggedIn ? "Dashboard" : "Free Trial"}
              </Button>
            </Link>
          </div>

          <div className="flex gap-3 ml-auto lg:hidden">
            <GithubLink />
            <Button
              variant="primary"
              className="relative size-8 p-0"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-1.5">
                <span
                  className="block h-px w-full bg-canvas transition-all duration-300 ease origin-center"
                  style={{
                    transform: mobileMenuOpen
                      ? "translateY(5px) rotate(45deg)"
                      : "none",
                  }}
                ></span>
                <span
                  className="block h-px w-full bg-canvas transition-all duration-300 ease"
                  style={{
                    opacity: mobileMenuOpen ? 0 : 1,
                  }}
                ></span>
                <span
                  className="block h-px w-full bg-canvas transition-all duration-300 ease origin-center"
                  style={{
                    transform: mobileMenuOpen
                      ? "translateY(-5px) rotate(-45deg)"
                      : "none",
                  }}
                ></span>
              </div>
            </Button>
          </div>
        </div>

        <div
          className="absolute duration-300 h-0 left-0 overflow-hidden top-12 transition-all w-full bg-canvas lg:hidden ease"
          style={{
            height: mobileMenuOpen ? routes.length * 48 + 64 + "px" : "0",
            borderBottomWidth: mobileMenuOpen ? "1px" : "0",
          }}
        >
          {routes.map((link) => {
            return (
              <Link
                href={link.href}
                key={link.href}
                data-track-event="nav_link_clicked"
                data-track-label={link.label.toLowerCase()}
                data-track-section="navbar_mobile"
              >
                <div
                  className="flex py-3 items-center px-6 hover:bg-accent"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </div>
              </Link>
            );
          })}

          <Link
            href={isLoggedIn ? "/dashboard" : dashboardLink}
            className="px-6"
            data-track-event="cta_click"
            data-track-label={
              isLoggedIn ? "nav_dashboard_mobile" : "nav_free_trial_mobile"
            }
            data-track-section="navbar"
          >
            <Button
              variant="primary"
              className="mt-6 w-[calc(100%-48px)] h-10"
              aria-label={isLoggedIn ? "Go to dashboard" : "Start free trial"}
            >
              {isLoggedIn ? "Dashboard" : "Free Trial"}
            </Button>
          </Link>
        </div>
      </nav>
      <div
        className={`fixed h-screen left-0 top-0 w-screen z-41 lg:hidden bg-overlay transition-opacity duration-300 ease ${
          mobileMenuOpen
            ? "opacity-80 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setMobileMenuOpen(false)}
      ></div>
    </>
  );
};

export default Navbar;
