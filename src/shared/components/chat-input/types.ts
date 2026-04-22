export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  chainOfThought?: { steps?: { label: string }[]; tools?: unknown };
  isThinking?: boolean;
  chainOfThoughtComplete?: boolean;
  contentComplete?: boolean;
  currentStep?: number;
  completedSteps?: number;
}

export interface ChatBotDemoAutoPlayProps {
  className?: string;
  showModelLogos?: boolean;
  showFrame?: boolean;
  staticPrompt?: string | null;
  staticModelName?: string | null;
  interactive?: boolean;
  placeholderClassName?: string;
  /** Cap visible placeholder/text lines. Applies max-height in `lh` units. */
  maxLines?: number;
}

export interface ModelLogosBarProps {
  onModelClick?: () => void;
}

export interface WaitlistProviderProps {
  waitlistRef: React.MutableRefObject<(() => void) | null>;
}
