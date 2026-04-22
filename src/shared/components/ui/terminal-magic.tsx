"use client";
import { LazyMotion, domAnimation, m, useInView } from "motion/react";
import {
  Children,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/shared/lib/utils";

interface SequenceValue {
  completeItem: (index: number) => void;
  activeIndex: number;
  sequenceStarted: boolean;
}

export const SequenceContext = createContext<SequenceValue | null>(null);

export const useSequence = () => useContext(SequenceContext);

export const ItemIndexContext = createContext<number | null>(null);
export const useItemIndex = () => useContext(ItemIndexContext);

interface AnimatedSpanProps {
  children?: React.ReactNode;
  delay?: number;
  className?: string;
  startOnView?: boolean;
  [key: string]: unknown;
}

export const AnimatedSpan = ({
  children,
  delay = 0,
  className,
  startOnView = false,
  ...props
}: AnimatedSpanProps) => {
  const elementRef = useRef(null);
  const isInView = useInView(elementRef, {
    amount: 0.3,
    once: true,
  });

  const sequence = useSequence();
  const itemIndex = useItemIndex();
  const [hasStarted, setHasStarted] = useState(false);
  useEffect(() => {
    if (!sequence || itemIndex === null) return;
    if (!sequence.sequenceStarted) return;
    if (hasStarted) return;
    if (sequence.activeIndex === itemIndex) {
      setHasStarted(true);
    }
  }, [sequence?.activeIndex, sequence?.sequenceStarted, hasStarted, itemIndex]);

  const shouldAnimate = sequence ? hasStarted : startOnView ? isInView : true;

  return (
    <LazyMotion features={domAnimation}>
      <m.div
        ref={elementRef}
        initial={{ opacity: 0, y: -5 }}
        animate={shouldAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: -5 }}
        transition={{ duration: 0.3, delay: sequence ? 0 : delay / 1000 }}
        className={cn("grid text-sm font-normal tracking-tight", className)}
        onAnimationComplete={() => {
          if (!sequence) return;
          if (itemIndex === null) return;
          sequence.completeItem(itemIndex);
        }}
        {...props}
      >
        {children}
      </m.div>
    </LazyMotion>
  );
};

interface TypingAnimationProps {
  children: string;
  className?: string;
  duration?: number;
  delay?: number;
  as?: React.ElementType;
  startOnView?: boolean;
  [key: string]: unknown;
}

export const TypingAnimation = ({
  children,
  className,
  duration = 60,
  delay = 0,
  as: Component = "span",
  startOnView = true,
  ...props
}: TypingAnimationProps) => {
  if (typeof children !== "string") {
    throw new Error("TypingAnimation: children must be a string. Received:");
  }

  const MotionComponent = Component;

  const [displayedText, setDisplayedText] = useState("");
  const [started, setStarted] = useState(false);
  const elementRef = useRef(null);
  const isInView = useInView(elementRef, {
    amount: 0.3,
    once: true,
  });

  const sequence = useSequence();
  const itemIndex = useItemIndex();
  const completeSequenceItem = sequence?.completeItem;

  useEffect(() => {
    if (sequence && itemIndex !== null) {
      if (!sequence.sequenceStarted) return;
      if (started) return;
      if (sequence.activeIndex === itemIndex) {
        setStarted(true);
      }
      return;
    }

    if (!startOnView) {
      const startTimeout = setTimeout(() => setStarted(true), delay);
      return () => clearTimeout(startTimeout);
    }

    if (!isInView) return;

    const startTimeout = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(startTimeout);
  }, [
    delay,
    startOnView,
    isInView,
    started,
    sequence?.activeIndex,
    sequence?.sequenceStarted,
    itemIndex,
  ]);

  useEffect(() => {
    if (!started) return;

    let i = 0;
    const typingEffect = setInterval(() => {
      if (i < children.length) {
        setDisplayedText(children.substring(0, i + 1));
        i++;
      } else {
        clearInterval(typingEffect);
        if (completeSequenceItem && itemIndex !== null) {
          completeSequenceItem(itemIndex);
        }
      }
    }, duration);

    return () => {
      clearInterval(typingEffect);
    };
  }, [children, duration, started, completeSequenceItem, itemIndex]);

  return (
    <MotionComponent
      ref={elementRef}
      className={cn("text-sm", className)}
      {...props}
    >
      {displayedText}
    </MotionComponent>
  );
};

interface TerminalMagicProps {
  children: React.ReactNode;
  className?: string;
  sequence?: boolean;
  startOnView?: boolean;
  centered?: boolean;
}

export const TerminalMagic = ({
  children,
  className,
  sequence = true,
  startOnView = true,
  centered = true,
}: TerminalMagicProps) => {
  const containerRef = useRef(null);
  const isInView = useInView(containerRef, {
    amount: 0.3,
    once: true,
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const sequenceHasStarted = sequence ? !startOnView || isInView : false;

  const completeItem = useCallback((index: number) => {
    setActiveIndex((current) => (index === current ? current + 1 : current));
  }, []);

  const contextValue = useMemo(() => {
    if (!sequence) return null;
    return {
      completeItem,
      activeIndex,
      sequenceStarted: sequenceHasStarted,
    };
  }, [sequence, activeIndex, sequenceHasStarted, completeItem]);

  const wrappedChildren = useMemo(() => {
    if (!sequence) return children;
    const array = Children.toArray(children).filter((child) => {
      if (typeof child !== "string") return true;
      return child.trim().length > 0;
    });
    return array.map((child, index) => {
      const key =
        typeof child === "object" && child !== null && "key" in child
          ? child.key
          : null;
      return (
        <ItemIndexContext.Provider
          key={key || `terminal-item-${index}`}
          value={index}
        >
          {child}
        </ItemIndexContext.Provider>
      );
    });
  }, [children, sequence]);

  const terminalContent = (
    <div
      ref={containerRef}
      className={cn("z-0 flex flex-col h-full w-full max-w-xl", className)}
    >
      <div className="border-border/10 bg-canvas border-b flex flex-col gap-y-1 p-2 shrink-0">
        <div className="flex flex-row gap-x-1">
          <div className="bg-surface h-2 rounded-full w-2"></div>
          <div className="bg-surface h-2 rounded-full w-2"></div>
          <div className="bg-surface h-2 rounded-full w-2"></div>
        </div>
      </div>
      <pre className="scrollbar-thumb-gray-600 scrollbar-track-transparent bg-canvas overflow-auto p-6 flex-1 min-h-0">
        <code className="gap-y-1 grid">{wrappedChildren}</code>
      </pre>
    </div>
  );

  const content = centered ? (
    <div className="flex justify-center">{terminalContent}</div>
  ) : (
    terminalContent
  );

  if (!sequence) return content;

  return (
    <SequenceContext.Provider value={contextValue}>
      {content}
    </SequenceContext.Provider>
  );
};
