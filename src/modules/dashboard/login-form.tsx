"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { supabase } from "@/shared/lib/supabase/client";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";
import { Loader2, ArrowLeft, Mail } from "lucide-react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import GridLines from "@/shared/components/grid-lines/grid-lines";

// ─── Design tokens (always light on the login page) ──────────────────────────

const CANVAS   = "#f6f4f0";   // cream — main card bg
const INK      = "#222121";   // dark charcoal — matches the Nixtla logo
const GRAY_BTN = "#e2dfd9";   // warm gray — terms / privacy buttons

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isValidEmail(e: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

// ─── Icons ───────────────────────────────────────────────────────────────────

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill={INK}>
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  );
}

// ─── OTP boxes ────────────────────────────────────────────────────────────────

function OtpInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { refs.current[0]?.focus(); }, []);

  const set = (i: number, char: string) => {
    if (char && !/^\d$/.test(char)) return;
    const arr = value.split("");
    arr[i] = char;
    onChange(arr.join("").slice(0, 6).padEnd(6, "").trimEnd());
    if (char && i < 5) refs.current[i + 1]?.focus();
  };

  return (
    <div className="flex" style={{ gap: "10px" }}>
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ""}
          onChange={(e) => set(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value[i] && i > 0) refs.current[i - 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            const p = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
            onChange(p);
            refs.current[Math.min(p.length, 5)]?.focus();
          }}
          disabled={disabled}
          aria-label={`Digit ${i + 1}`}
          className="bg-transparent text-center text-xl font-mono outline-none border transition-colors disabled:opacity-50"
          style={{ width: "48px", height: "48px", borderColor: `${INK}40`, color: INK }}
        />
      ))}
    </div>
  );
}

// ─── Terminal preview ─────────────────────────────────────────────────────────

function TerminalPreview() {
  return (
    <div className="w-[465px] border border-white/25 shadow-2xl overflow-hidden" style={{ backgroundColor: `${CANVAS}ee`, height: "384px" }}>
      <div className="flex items-center gap-1.5 px-4 py-3 border-b" style={{ borderColor: `${INK}20` }}>
        <span className="dot-close" />
        <span className="dot-minimize" />
        <span className="dot-maximize" />
      </div>
      <div className="p-5 font-mono text-[0.72rem] leading-5 space-y-0" style={{ color: INK }}>
        <p><span className="opacity-50">$</span> npx @nixtla/mcp-server</p>
        <p style={{ color: "#4a7c6f" }}>[INFO] Initializing Nixtla MCP Server...</p>
        <p style={{ color: "#4a7c6f" }}>[SUCCESS] ✓ Nixtla AI is ready to forecast</p>
        <p className="mt-2 opacity-60">&gt; User: Forecast my sales using state-of-the-art</p>
        <p className="mt-2" style={{ color: "#4a7c6f" }}>[THINKING] Evaluating 250e forecasting</p>
        <p className="opacity-80">• Comparing TimeGPT, Chronos, and statistical methods</p>
        <p className="opacity-50">[PROGRESS]</p>
        <div className="w-full h-2 my-0.5" style={{ backgroundColor: `${INK}20` }}>
          <div className="h-full w-full" style={{ backgroundColor: "#5b7ac5" }} />
        </div>
        <p className="opacity-50">100%</p>
        <p className="mt-2" style={{ color: "#4a7c6f" }}>[SUCCESS] ✓ Forecast plan and results ready</p>
        <p className="opacity-80">└── Best model: TimeGPT-2</p>
        <p className="opacity-80">└── Accuracy: 94.2%</p>
        <p className="opacity-80">└── Forecast saved to ./forecast.csv</p>
        <p className="mt-1 opacity-50">$</p>
      </div>
    </div>
  );
}

// ─── Right panel (bg image + gridlines + terminal) ────────────────────────────

function RightPanel() {
  const panelRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [hLines, setHLines] = useState(["30%", "70%"]);
  const [vLines, setVLines] = useState(["20%", "80%"]);

  useEffect(() => {
    const update = () => {
      const panel = panelRef.current;
      const frame = frameRef.current;
      if (!panel || !frame) return;
      const panelRect = panel.getBoundingClientRect();
      const frameRect = frame.getBoundingClientRect();
      const left   = ((frameRect.left   - panelRect.left) / panelRect.width  * 100).toFixed(2);
      const right  = ((frameRect.right  - panelRect.left) / panelRect.width  * 100).toFixed(2);
      const top    = ((frameRect.top    - panelRect.top)  / panelRect.height * 100).toFixed(2);
      const bottom = ((frameRect.bottom - panelRect.top)  / panelRect.height * 100).toFixed(2);
      setVLines([`${left}%`, `${right}%`]);
      setHLines([`${top}%`, `${bottom}%`]);
    };

    update();
    const ro = new ResizeObserver(update);
    if (frameRef.current) ro.observe(frameRef.current);
    window.addEventListener("resize", update);
    return () => { ro.disconnect(); window.removeEventListener("resize", update); };
  }, []);

  return (
    <div
      ref={panelRef}
      className="relative flex-1 hidden md:block"
      style={{
        backgroundImage: "url('/img/backgrounds/bg-carousel-3.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <GridLines id="login-right" hLines={hLines} vLines={vLines} dotColor="white" />
      {/* Terminal — centered, frame border so gridline dots land on its corners */}
      <div className="absolute inset-0 flex items-center justify-center z-30">
        <div ref={frameRef} style={{ border: "1px solid rgba(255,255,255,0.6)", padding: "16px" }}>
          <TerminalPreview />
        </div>
      </div>
    </div>
  );
}

// ─── Full login page ──────────────────────────────────────────────────────────

type Step = "buttons" | "email" | "otp" | "profile";

export function LoginPage({ onDevBypass }: { onDevBypass?: () => void } = {}) {
  const [step, setStep]                     = useState<Step>("buttons");
  const [email, setEmail]                   = useState("");
  const [emailLoading, setEmailLoading]     = useState(false);
  const [oauthLoading, setOauthLoading]     = useState<"github" | "google" | null>(null);
  const [otp, setOtp]                       = useState("");
  const [otpLoading, setOtpLoading]         = useState(false);
  const [message, setMessage]               = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [captchaToken, setCaptchaToken]     = useState<string | null>(null);
  const captchaRef = useRef<TurnstileInstance>(null);

  // Profile form state
  const [profileName, setProfileName]               = useState("");
  const [profileJobTitle, setProfileJobTitle]       = useState("");
  const [profileCompany, setProfileCompany]         = useState("");
  const [profileIntendedUse, setProfileIntendedUse] = useState("");

  // Dynamic gridlines — measured from the outer frame wrapper (not the card itself)
  const frameRef = useRef<HTMLDivElement>(null);
  const [hLines, setHLines] = useState(["25%", "75%"]);
  const [vLines, setVLines] = useState(["28.3%", "71.7%"]);

  useEffect(() => {
    const update = () => {
      const frame = frameRef.current;
      if (!frame) return;
      const rect = frame.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const left   = (rect.left   / vw * 100).toFixed(2);
      const right  = (rect.right  / vw * 100).toFixed(2);
      const top    = (rect.top    / vh * 100).toFixed(2);
      const bottom = (rect.bottom / vh * 100).toFixed(2);
      setVLines([`${left}%`, `${right}%`]);
      setHLines([`${top}%`, `${bottom}%`]);
    };

    update();
    const ro = new ResizeObserver(update);
    if (frameRef.current) ro.observe(frameRef.current);
    window.addEventListener("resize", update);
    return () => { ro.disconnect(); window.removeEventListener("resize", update); };
  }, [step]);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const isDisabled   = emailLoading || oauthLoading !== null;
  const isEmailValid = isValidEmail(email);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (otp.length === 6 && step === "otp") handleVerifyOtp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const handleOAuth = async (provider: "github" | "google") => {
    // In dev/designer mode preview the OTP step directly
    if (onDevBypass) {
      if (!email) setEmail("designer@nixtla.io");
      setStep("otp");
      setResendCooldown(60);
      return;
    }
    setOauthLoading(provider);
    setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) { setMessage(error.message); setOauthLoading(null); }
  };

  const handleSendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!email || !isEmailValid) return;
    setEmailLoading(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, captchaToken: captchaToken ?? undefined },
    });
    captchaRef.current?.reset();
    setCaptchaToken(null);
    setEmailLoading(false);
    if (error) { setMessage(error.message); }
    else { setStep("otp"); setResendCooldown(60); }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) return;
    // Dev mode — skip Supabase and go straight to profile setup
    if (onDevBypass) { setStep("profile"); return; }
    setOtpLoading(true);
    setMessage("");
    const { error } = await supabase.auth.verifyOtp({ email, token: otp, type: "email" });
    if (error) { setMessage(error.message); setOtpLoading(false); }
    else { setStep("profile"); setOtpLoading(false); }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (onDevBypass) {
      onDevBypass(); // set auth flag in localStorage
      window.location.href = "/dashboard/api-keys";
      return;
    }
    // Production: save profile data, then dashboard auth gate takes over
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || (turnstileSiteKey && !captchaToken)) return;
    setMessage("");
    setOtp("");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, captchaToken: captchaToken ?? undefined },
    });
    captchaRef.current?.reset();
    setCaptchaToken(null);
    if (error) setMessage(error.message);
    else { setResendCooldown(60); setMessage("A new code has been sent."); }
  };

  // ── Profile setup step ───────────────────────────────────────────────────
  if (step === "profile") {
    return (
      <div className="fixed inset-0 flex" style={{ backgroundColor: CANVAS }}>
        {/* Left panel — 581px, 30px padding each side = 521px content */}
        <div
          className="relative flex flex-col justify-center shrink-0"
          style={{
            width: "581px",
            paddingLeft: "30px",
            paddingRight: "30px",
            paddingTop: "60px",
            paddingBottom: "60px",
            color: INK,
          }}
        >
          {/* Decorative separator lines */}
          <div className="absolute left-[30px] right-[30px]" style={{ top: "60px", height: "1px", backgroundColor: `${INK}25` }} />
          <div className="absolute left-[30px] right-[30px]" style={{ bottom: "60px", height: "1px", backgroundColor: `${INK}25` }} />

          {/* STEP 1 eyebrow */}
          <p className="eyebrow-sm" style={{ color: INK, marginBottom: "28px" }}>Step 1</p>

          {/* Heading — DotGothic16, 38px */}
          <h1 className="font-dot-gothic leading-none" style={{ fontSize: "38px", color: INK, marginBottom: "16px" }}>
            Profile setup
          </h1>

          {/* Subtitle */}
          <p className="text-sm" style={{ color: INK, marginBottom: "60px" }}>
            We&apos;ll personalize your experience based on your needs.
          </p>

          {/* Form */}
          <form onSubmit={handleProfileSubmit} className="flex flex-col gap-5">
            {/* Full Name */}
            <div>
              <label className="eyebrow-sm block" style={{ color: INK, marginBottom: "9px" }}>Full Name</label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full h-10 px-3 text-sm outline-none"
                style={{ borderBottom: `1px solid ${INK}30`, color: INK, backgroundColor: `${INK}07` }}
              />
            </div>

            {/* Job Title */}
            <div>
              <label className="eyebrow-sm block" style={{ color: INK, marginBottom: "9px" }}>Job Title</label>
              <input
                type="text"
                value={profileJobTitle}
                onChange={(e) => setProfileJobTitle(e.target.value)}
                className="w-full h-10 px-3 text-sm outline-none"
                style={{ borderBottom: `1px solid ${INK}30`, color: INK, backgroundColor: `${INK}07` }}
              />
            </div>

            {/* Company */}
            <div>
              <label className="eyebrow-sm block" style={{ color: INK, marginBottom: "9px" }}>Company</label>
              <input
                type="text"
                value={profileCompany}
                onChange={(e) => setProfileCompany(e.target.value)}
                className="w-full h-10 px-3 text-sm outline-none"
                style={{ borderBottom: `1px solid ${INK}30`, color: INK, backgroundColor: `${INK}07` }}
              />
            </div>

            {/* Intended Use */}
            <div>
              <label className="eyebrow-sm block" style={{ color: INK, marginBottom: "9px" }}>Intended Use*</label>
              <input
                type="text"
                value={profileIntendedUse}
                onChange={(e) => setProfileIntendedUse(e.target.value)}
                placeholder="Tell us about your forecasting needs"
                className="w-full h-10 px-3 text-sm outline-none"
                style={{ borderBottom: `1px solid ${INK}30`, color: INK, backgroundColor: `${INK}07` }}
              />
            </div>

            {/* Fine print */}
            <p className="text-xs leading-relaxed" style={{ color: INK, opacity: 0.5 }}>
              If you were already on the TimeGPT 2.0 waitlist, you&apos;re automatically included. No need to submit the form again.
            </p>

            {/* Submit */}
            <button
              type="submit"
              data-track-event="cta_click"
              data-track-label="profile_complete"
              data-track-section="profile_setup"
              className="w-full h-10 flex items-center justify-center text-base font-supply uppercase tracking-wide transition-opacity hover:opacity-80"
              style={{ backgroundColor: INK, color: CANVAS }}
            >
              Complete Profile
            </button>
          </form>
        </div>

        <RightPanel />
      </div>
    );
  }

  // ── OTP step — full-screen split layout ──────────────────────────────────
  if (step === "otp") {
    return (
      <div className="fixed inset-0 flex" style={{ backgroundColor: CANVAS }}>
        {/* Left panel — 40% wide, 30px padding each side */}
        <div
          className="flex flex-col justify-center shrink-0"
          style={{
            width: "581px",
            paddingLeft: "30px",
            paddingRight: "81px",
            paddingTop: "60px",
            paddingBottom: "60px",
            color: INK,
          }}
        >
          {/* Logo */}
          <div style={{ marginBottom: "60px" }}>
            <Image src="/img/logo/full-black.svg" alt="Nixtla" width={110} height={22} className="h-5 w-auto" />
          </div>

          {/* Heading — 36px, line-height 1.0 */}
          <h1
            className="font-normal leading-none"
            style={{ fontSize: "36px", color: INK, marginBottom: "20px" }}
          >
            Enter Verification Code
          </h1>

          {/* Subtitle — 20px gap above (set by heading mb), 60px gap below */}
          <p className="text-sm" style={{ color: INK, marginBottom: "60px" }}>
            We sent a 6 digit code to{" "}
            <span className="font-semibold">{email}</span>
          </p>

          {/* YOUR CODE label */}
          <p className="eyebrow-sm" style={{ color: INK, marginBottom: "10px" }}>Your Code</p>

          {/* OTP boxes — 48×48px, 10px gap */}
          <OtpInput value={otp} onChange={setOtp} disabled={otpLoading} />

          {otpLoading && <Loader2 className="h-5 w-5 animate-spin" style={{ color: INK, marginTop: "16px" }} />}

          {message && (
            <p className={cn("text-sm", message.includes("sent") ? "text-green-700" : "text-red-600")} style={{ marginTop: "12px" }}>
              {message}
            </p>
          )}

          {turnstileSiteKey && (
            <div style={{ marginTop: "16px" }}>
              <Turnstile
                ref={captchaRef}
                siteKey={turnstileSiteKey}
                onSuccess={(t) => setCaptchaToken(t)}
                onExpire={() => setCaptchaToken(null)}
                onError={() => setCaptchaToken(null)}
                options={{ theme: "light", size: "flexible" }}
              />
            </div>
          )}

          {/* Resend — 30px below OTP boxes */}
          <button
            type="button"
            onClick={handleResend}
            disabled={resendCooldown > 0 || otpLoading || (!!turnstileSiteKey && !captchaToken)}
            className="eyebrow-sm text-left disabled:opacity-40 transition-colors"
            style={{ color: "#5b7ac5", marginTop: "30px" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = "#3d5a9e"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = "#5b7ac5"; }}
          >
            {resendCooldown > 0 ? `Resend code in ${resendCooldown}sec` : "Resend code"}
          </button>

          {/* Use different email — 60px below resend */}
          <button
            type="button"
            onClick={() => { setStep("buttons"); setOtp(""); setMessage(""); setResendCooldown(0); }}
            disabled={otpLoading}
            className="flex items-center gap-2 eyebrow-sm disabled:opacity-40 transition-opacity"
            style={{ color: INK, marginTop: "60px" }}
          >
            <ArrowLeft className="h-3 w-3" />
            Use different email
          </button>
        </div>

        <RightPanel />
      </div>
    );
  }

  // ── Buttons / Email step — centered card on bg photo ─────────────────────
  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{
        backgroundImage: "url('/img/backgrounds/bg-carousel-3.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Gridlines — dots land exactly on the four corners of the outer frame */}
      <GridLines id="login-bg" hLines={hLines} vLines={vLines} dotColor="white" />

      {/*
        Outer frame — 16 px transparent gap on every side so the background
        shows through between the frame border and the card edge.
        The gridline dots will sit at the four corners of this element.
      */}
      <div
        ref={frameRef}
        className="relative z-30"
        style={{
          padding: "16px",
          border: "1px solid rgba(255,255,255,0.92)",
          maxWidth: "calc(100vw - 2rem)",
        }}
      >
      {/* Card — 625 px wide, height driven by content + 60 px top/bottom padding */}
      <div
        className="w-[625px] shadow-2xl"
        style={{
          maxWidth: "100%",
          backgroundColor: CANVAS,
          color: INK,
          paddingTop: "60px",
          paddingBottom: "60px",
        }}
      >
        {/* Logo */}
        <div className="flex justify-center" style={{ marginBottom: "60px" }}>
          <Image src="/img/logo/full-black.svg" alt="Nixtla" width={110} height={22} className="h-5 w-auto" />
        </div>

        <div className="flex flex-col items-center">
          {step === "email" ? (
            /* ── Email entry ── */
            <>
              <div className="text-center w-[461px]" style={{ marginBottom: "60px" }}>
                <h1 className="font-dot-gothic leading-tight mb-1" style={{ fontSize: "50px", color: INK }}>
                  Time GPT
                </h1>
                <p className="text-sm" style={{ color: INK }}>Enter your email to continue</p>
              </div>

              <form onSubmit={handleSendCode} className="flex flex-col gap-3 w-[461px]" style={{ marginBottom: "30px" }}>
                <Input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isDisabled}
                  autoFocus
                  required
                  style={{ borderColor: `${INK}50`, color: INK }}
                />
                {turnstileSiteKey && (
                  <Turnstile
                    ref={captchaRef}
                    siteKey={turnstileSiteKey}
                    onSuccess={(t) => setCaptchaToken(t)}
                    onExpire={() => setCaptchaToken(null)}
                    onError={() => setCaptchaToken(null)}
                    options={{ theme: "light", size: "flexible" }}
                  />
                )}
                <button
                  type="submit"
                  disabled={isDisabled || !isEmailValid || (!!turnstileSiteKey && !captchaToken)}
                  className="w-full h-10 flex items-center justify-center gap-2 border text-base font-supply uppercase tracking-wide transition-opacity hover:opacity-80 disabled:opacity-40"
                  style={{ borderColor: INK, color: INK, backgroundColor: "transparent" }}
                >
                  {emailLoading ? <><Loader2 className="h-4 w-4 animate-spin" />Sending...</> : "Send auth code"}
                </button>
              </form>

              {message && (
                <p className={cn("text-sm text-center w-[461px]", message.includes("Check") ? "text-green-700" : "text-red-600")} style={{ marginBottom: "16px" }}>
                  {message}
                </p>
              )}

              <button
                type="button"
                className="flex items-center justify-center gap-1 text-sm transition-opacity hover:opacity-70"
                style={{ color: INK }}
                onClick={() => { setStep("buttons"); setMessage(""); }}
              >
                <ArrowLeft className="h-3 w-3" />
                Back
              </button>
            </>
          ) : (
            /* ── Provider buttons ── */
            <>
              {/* Heading */}
              <div className="text-center w-[461px]" style={{ marginBottom: "60px" }}>
                <h1 className="font-dot-gothic leading-tight mb-1" style={{ fontSize: "50px", color: INK }}>
                  Time GPT
                </h1>
                <p className="text-sm" style={{ color: INK }}>Generative AI for Time Series</p>
              </div>

              {/* Sign-in buttons — 461×40px, 24px gap */}
              <div className="flex flex-col gap-6 w-[461px]" style={{ marginBottom: "30px" }}>
                {[
                  { label: "Sign in with Google", provider: "google" as const, icon: <GoogleIcon /> },
                  { label: "Sign in with GitHub", provider: "github" as const, icon: <GithubIcon /> },
                ].map(({ label, provider, icon }) => (
                  <button
                    key={provider}
                    type="button"
                    onClick={() => handleOAuth(provider)}
                    disabled={isDisabled}
                    data-track-event="cta_click"
                    data-track-label={`login_${provider}`}
                    data-track-section="login"
                    className="w-full h-10 flex items-center justify-center gap-3 border text-base font-supply uppercase tracking-wide transition-opacity hover:opacity-80 disabled:opacity-40"
                    style={{ borderColor: INK, color: INK, backgroundColor: "transparent" }}
                  >
                    {oauthLoading === provider ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
                    {oauthLoading === provider ? "Connecting..." : label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    if (onDevBypass) {
                      if (!email) setEmail("designer@nixtla.io");
                      setStep("otp");
                      setResendCooldown(60);
                    } else {
                      setStep("email");
                    }
                  }}
                  disabled={isDisabled}
                  data-track-event="cta_click"
                  data-track-label="login_email"
                  data-track-section="login"
                  className="w-full h-10 flex items-center justify-center gap-3 border text-base font-supply uppercase tracking-wide transition-opacity hover:opacity-80 disabled:opacity-40"
                  style={{ borderColor: INK, color: INK, backgroundColor: "transparent" }}
                >
                  <Mail className="h-4 w-4 shrink-0" style={{ color: INK }} />
                  Sign in with Email
                </button>
              </div>

              {/* Terms / Privacy — gray background buttons */}
              <div className="flex items-center justify-center gap-3" style={{ marginBottom: "23px" }}>
                {["Terms of Service", "Privacy Policy"].map((label) => (
                  <button
                    key={label}
                    type="button"
                    className="px-3 py-1 text-[0.65rem] uppercase tracking-wider transition-opacity hover:opacity-70"
                    style={{ backgroundColor: GRAY_BTN, color: INK }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Fine print */}
              <p className="text-center text-xs leading-relaxed w-[461px]" style={{ color: INK, opacity: 0.55 }}>
                By continuing, you agree to our terms and conditions and to receive
                periodic emails with updates. Made with love in San Francisco.
              </p>

              {/* Dev bypass */}
              {onDevBypass && (
                <div className="text-center mt-4">
                  <button
                    type="button"
                    onClick={onDevBypass}
                    className="text-[0.6rem] uppercase tracking-widest transition-opacity hover:opacity-60"
                    style={{ color: INK, opacity: 0.25 }}
                  >
                    Continue as designer
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      </div> {/* /outer frame */}
    </div>
  );
}

// Backward-compat alias
export { LoginPage as LoginForm };
