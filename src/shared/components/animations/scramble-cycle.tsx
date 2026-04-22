"use client";

import { useState, useEffect, useRef } from "react";
import { useScramble } from "@/shared/hooks/use-scramble";
import { cn } from "@/shared/lib/utils";

const HOLD_MS = 2200;

interface ScrambleCycleProps {
  words: string[];
  className?: string;
  holdMs?: number;
}

export default function ScrambleCycle({
  words,
  className,
  holdMs = HOLD_MS,
}: ScrambleCycleProps) {
  const [index, setIndex] = useState(1);
  const [active, setActive] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(null);

  const { display, ref } = useScramble(words[index], active);

  useEffect(() => {
    const initialDelay = setTimeout(() => {
      setActive(true);

      timerRef.current = setInterval(() => {
        setIndex((prev) => (prev + 1) % words.length);
      }, holdMs);
    }, holdMs);

    return () => {
      clearTimeout(initialDelay);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [words, holdMs]);

  return (
    <span ref={ref} className={cn("font-dot-gothic", className)}>
      {active ? display : words[0]}
    </span>
  );
}
