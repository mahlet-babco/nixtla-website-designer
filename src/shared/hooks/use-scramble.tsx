"use client";

import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";

// ── Config ────────────────────────────────────────────────────────────────────

const CHAR_RANGE: [number, number] = [65, 125];
const SCRAMBLE_FRAMES = 5;
const SETTLE_DELAY = 2;
const SPEED = 0.6;

function randomChar() {
  return String.fromCharCode(
    Math.floor(Math.random() * (CHAR_RANGE[1] - CHAR_RANGE[0] + 1)) +
      CHAR_RANGE[0]
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────

/**
 * Scramble text effect: on activation, characters cycle through random chars
 * and settle left→right. Returns the current display string and a ref to
 * attach to the container for width-locking (prevents jitter).
 */
export function useScramble(text: string, isActive: boolean) {
  const [display, setDisplay] = useState(text);
  const ref = useRef<HTMLSpanElement>(null);
  const widthRef = useRef<number | null>(null);
  const rafRef = useRef(0);
  const controlRef = useRef<number[]>([]);
  const prevRef = useRef(0);

  // Lock width to prevent jitter during scramble.
  // ResizeObserver handles elements hidden on mount (mobile menus, etc.)
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const lock = () => {
      /* istanbul ignore next -- guard against duplicate lock calls */
      if (widthRef.current !== null) return;
      const w = el.getBoundingClientRect().width;
      if (w > 0) {
        widthRef.current = w;
        el.style.width = `${w}px`;
      }
    };

    lock();

    /* istanbul ignore next -- ResizeObserver path for elements hidden at mount */
    if (widthRef.current === null) {
      const ro = new ResizeObserver(() => {
        lock();
        if (widthRef.current !== null) ro.disconnect();
      });
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, []);

  // Reset display when deactivated
  if (!isActive && display !== text) setDisplay(text);

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    if (!isActive) return;

    prevRef.current = 0;
    controlRef.current = text
      .split("")
      .map((c, i) => (c === " " ? 0 : SCRAMBLE_FRAMES + i * SETTLE_DELAY));

    const interval = 1000 / (60 * SPEED);
    const draw = (time: number) => {
      if (!prevRef.current) prevRef.current = time;
      if (time - prevRef.current >= interval) {
        prevRef.current = time;
        const ctrl = controlRef.current;
        setDisplay(
          text
            .split("")
            .map((char, i) => {
              if (char === " ") return " ";
              if (ctrl[i] > 0) {
                ctrl[i]--;
                return randomChar();
              }
              return char;
            })
            .join("")
        );
      }
      if (controlRef.current.some((c) => c > 0)) {
        rafRef.current = requestAnimationFrame(draw);
      } else {
        setDisplay(text);
      }
    };
    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isActive, text]);

  return { display, ref };
}

// ── Component ─────────────────────────────────────────────────────────────────

/** Inline scramble text element. Wrap any string in this for the effect. */
export function ScrambleText({
  text,
  isActive,
}: {
  text: string;
  isActive: boolean;
}) {
  const { display, ref } = useScramble(text, isActive);
  return (
    <span ref={ref} className="inline-block overflow-hidden">
      {display}
    </span>
  );
}

// ── Helper ────────────────────────────────────────────────────────────────────

/** Recursively wraps string children with ScrambleText, leaves other nodes intact. */
export function scrambleChildren(
  children: ReactNode,
  isActive: boolean
): ReactNode {
  if (typeof children === "string") {
    return <ScrambleText text={children} isActive={isActive} />;
  }
  if (Array.isArray(children)) {
    return children.map((child, i) =>
      typeof child === "string" ? (
        <ScrambleText key={i} text={child} isActive={isActive} />
      ) : (
        child
      )
    );
  }
  return children;
}
