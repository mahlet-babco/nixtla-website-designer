"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  AnimatedSpan,
  TerminalMagic,
  TypingAnimation,
  useSequence,
  useItemIndex,
} from "@/shared/components/ui/terminal-magic";
import { cn } from "@/shared/lib/utils";

const TOTAL_BLOCKS = 20;
const PROGRESS_DURATION_MS = 2500;

function AnimatedProgressBar({ className }: { className?: string }) {
  const sequence = useSequence();
  const itemIndex = useItemIndex();
  const [blocks, setBlocks] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const completedRef = useRef(false);

  // Keep refs to avoid stale closures without making them interval deps
  const sequenceRef = useRef<ReturnType<typeof useSequence>>(null);
  const itemIndexRef = useRef<ReturnType<typeof useItemIndex>>(null);
  sequenceRef.current = sequence;
  itemIndexRef.current = itemIndex;

  useEffect(() => {
    if (!sequence || itemIndex === null) return;
    if (!sequence.sequenceStarted) return;
    if (hasStarted) return;
    if (sequence.activeIndex === itemIndex) {
      setHasStarted(true);
    }
  }, [sequence, itemIndex, hasStarted]);

  // Only depends on hasStarted — runs exactly once when progress starts
  useEffect(() => {
    if (!hasStarted) return;

    const intervalMs = PROGRESS_DURATION_MS / TOTAL_BLOCKS;
    let count = 0;
    const interval = setInterval(() => {
      count++;
      setBlocks(count);
      if (count >= TOTAL_BLOCKS) {
        clearInterval(interval);
        if (!completedRef.current) {
          completedRef.current = true;
          sequenceRef.current?.completeItem(itemIndexRef.current!);
        }
      }
    }, intervalMs);

    return () => clearInterval(interval);
  }, [hasStarted]);

  if (!hasStarted) return null;

  const filled = "█".repeat(blocks);
  const empty = "█".repeat(TOTAL_BLOCKS - blocks);
  const percent = Math.round((blocks / TOTAL_BLOCKS) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn("grid text-sm font-normal tracking-tight", className)}
    >
      <span>
        [PROGRESS]{" "}
        <span className="text-thinking">
          [<span>{filled}</span>
          <span className="opacity-20">{empty}</span>]
        </span>{" "}
        {percent}%
      </span>
    </motion.div>
  );
}

/**
 * NixtlaTerminal - Animated terminal showing MCP server initialization
 * Used in: cta-terminal.tsx
 */
function NixtlaTerminal() {
  return (
    <TerminalMagic
      centered={false}
      className="max-w-none [&_pre]:p-2 [&_pre]:sm:p-6"
    >
      <TypingAnimation className="text-ink font-mono font-light text-[13px]">
        $ npx @nixtla/mcp-server
      </TypingAnimation>

      <AnimatedSpan className="text-info text-xs font-mono font-light">
        [INFO] Initializing Nixtla MCP Server...
      </AnimatedSpan>

      <AnimatedSpan className="text-success text-xs font-mono font-light">
        [SUCCESS] ✓ Nixtla AI is ready to forecast
      </AnimatedSpan>

      <AnimatedSpan className="text-xs font-mono font-light">
        <span className="opacity-50">&nbsp;</span>
      </AnimatedSpan>

      <AnimatedSpan className="text-deephaze text-xs font-mono font-light">
        &gt; User: Forecast my sales using state-of-the-art models
      </AnimatedSpan>

      <AnimatedSpan className="text-xs font-mono font-light">
        <span className="opacity-50">&nbsp;</span>
      </AnimatedSpan>

      <AnimatedSpan className="text-thinking text-xs font-mono font-light">
        [THINKING] • Evaluating 250+ forecasting models
      </AnimatedSpan>
      <AnimatedSpan className="text-ink text-xs font-mono font-light">
        • Comparing TimeGPT, Chronos, and statistical methods
      </AnimatedSpan>

      <AnimatedProgressBar className="text-thinking text-xs font-mono font-light" />

      <AnimatedSpan className="text-xs font-mono font-light">
        <span className="opacity-50">&nbsp;</span>
      </AnimatedSpan>

      <AnimatedSpan className="text-success text-xs font-mono font-light">
        [SUCCESS] ✓ Forecast plan and results ready
      </AnimatedSpan>
      <AnimatedSpan className="text-ink text-xs font-mono font-light">
        └─ Best model: TimeGPT-2
      </AnimatedSpan>
      <AnimatedSpan className="text-ink text-xs font-mono font-light">
        └─ Accuracy: 94.2%
      </AnimatedSpan>
      <AnimatedSpan className="text-ink text-xs font-mono font-light">
        └─ Forecast saved to ./forecast.csv
      </AnimatedSpan>

      <AnimatedSpan className="text-xs font-mono font-light">
        <span className="opacity-50">&nbsp;</span>
      </AnimatedSpan>

      <TypingAnimation className="text-ink text-xs font-mono font-light">
        $
      </TypingAnimation>
    </TerminalMagic>
  );
}

export default NixtlaTerminal;
