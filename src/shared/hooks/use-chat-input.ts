"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  SUGGESTIONS,
  SCRIPT,
  AGENT_ENGINES,
} from "@/shared/components/chat-input/constants";
import type { ChatMessage } from "@/shared/components/chat-input/types";

export const useChatInput = () => {
  const waitlistRef = useRef<(() => void) | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
  const [inputText, setInputText] = useState("");
  const [model, setModel] = useState(AGENT_ENGINES[0].id);
  const [modelSelectorOpen, setModelSelectorOpen] = useState(false);
  const [placeholderText, setPlaceholderText] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  const cancelRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const placeholderCancelRef = useRef(false);

  const selectedModel = AGENT_ENGINES.find((m) => m.id === model);

  const openWaitlist = useCallback(() => {
    waitlistRef.current?.();
  }, []);

  const typeText = useCallback(
    async (text: string, onUpdate: (current: string) => void, delay = 80) => {
      const chars = text.split("");
      let current = "";

      for (let i = 0; i < chars.length; i++) {
        if (cancelRef.current) return false;
        current += chars[i];
        onUpdate(current);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      return true;
    },
    []
  );

  const deleteText = useCallback(
    async (text: string, onUpdate: (current: string) => void, delay = 50) => {
      const chars = text.split("");

      for (let i = chars.length; i >= 0; i--) {
        if (placeholderCancelRef.current) return false;
        const current = chars.slice(0, i).join("");
        onUpdate(current);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      return true;
    },
    []
  );

  const streamText = useCallback(
    async (text: string, onUpdate: (current: string) => void, delay = 20) => {
      const words = text.split(" ");
      let current = "";

      for (let i = 0; i < words.length; i++) {
        if (cancelRef.current) return false;
        current += (i > 0 ? " " : "") + words[i];
        onUpdate(current);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      return true;
    },
    []
  );

  // Typewriter effect for placeholder suggestions — only when not focused and not started
  useEffect(() => {
    if (isFocused || hasStarted) {
      placeholderCancelRef.current = true;
      setPlaceholderText("");
      return;
    }

    placeholderCancelRef.current = false;
    let isRunning = true;

    const typePlaceholder = async (
      text: string,
      onUpdate: (current: string) => void,
      delay: number
    ) => {
      const chars = text.split("");
      let current = "";
      for (let i = 0; i < chars.length; i++) {
        if (placeholderCancelRef.current || !isRunning) return false;
        current += chars[i];
        onUpdate(current);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      return true;
    };

    const cycleSuggestions = async () => {
      for (let i = 0; i < SUGGESTIONS.length && isRunning; i++) {
        if (placeholderCancelRef.current) break;

        const suggestion = SUGGESTIONS[i];

        const typed = await typePlaceholder(
          suggestion,
          (current) => {
            if (!placeholderCancelRef.current) setPlaceholderText(current);
          },
          50
        );

        if (!typed || placeholderCancelRef.current) break;

        await new Promise((resolve) => setTimeout(resolve, 2000));

        if (placeholderCancelRef.current) break;

        await deleteText(
          suggestion,
          (current) => {
            if (!placeholderCancelRef.current) setPlaceholderText(current);
          },
          30
        );

        if (placeholderCancelRef.current) break;

        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      if (!placeholderCancelRef.current && isRunning) {
        cycleSuggestions();
      }
    };

    cycleSuggestions();

    return () => {
      isRunning = false;
      placeholderCancelRef.current = true;
    };
  }, [isFocused, hasStarted, deleteText]);

  const playScript = useCallback(async () => {
    cancelRef.current = false;
    setMessages([]);
    setCurrentMessageIndex(0);
    setIsPlaying(true);
    setHasStarted(true);

    for (let i = 0; i < SCRIPT.length; i++) {
      if (cancelRef.current) break;

      const scriptItem = SCRIPT[i];

      if (scriptItem.role === "user") {
        const typingComplete = await typeText(
          scriptItem.content,
          (current) => setInputText(current),
          80
        );

        if (!typingComplete) break;

        await new Promise((resolve) => setTimeout(resolve, 500));

        const userMsgId = `msg-${i}`;
        setMessages((prev) => [
          ...prev,
          { id: userMsgId, role: "user", content: scriptItem.content },
        ]);

        setInputText("");
        setCurrentMessageIndex(i + 1);
        await new Promise((resolve) => setTimeout(resolve, 800));
      } else {
        const msgId = `msg-${i}`;

        if (scriptItem.chainOfThought) {
          setMessages((prev) => [
            ...prev,
            {
              id: msgId,
              role: "assistant",
              chainOfThought: scriptItem.chainOfThought,
              content: "",
              isThinking: true,
              chainOfThoughtComplete: false,
              contentComplete: false,
            },
          ]);

          await new Promise((resolve) => setTimeout(resolve, 2000));

          const steps = scriptItem.chainOfThought.steps || [];
          for (let stepIndex = 0; stepIndex < steps.length; stepIndex++) {
            if (cancelRef.current) break;

            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === msgId
                  ? { ...msg, currentStep: stepIndex, isThinking: false }
                  : msg
              )
            );

            await new Promise((resolve) => setTimeout(resolve, 800));

            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === msgId
                  ? { ...msg, completedSteps: (msg.completedSteps || 0) + 1 }
                  : msg
              )
            );

            await new Promise((resolve) => setTimeout(resolve, 400));
          }

          if (scriptItem.chainOfThought.tools) {
            await new Promise((resolve) => setTimeout(resolve, 600));
          }

          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === msgId ? { ...msg, chainOfThoughtComplete: true } : msg
            )
          );

          await new Promise((resolve) => setTimeout(resolve, 500));
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: msgId,
              role: "assistant",
              content: "",
              contentComplete: false,
            },
          ]);
        }

        const contentComplete = await streamText(
          scriptItem.content,
          (current) => {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === msgId ? { ...msg, content: current } : msg
              )
            );
          },
          20
        );

        if (!contentComplete) break;

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === msgId ? { ...msg, contentComplete: true } : msg
          )
        );

        setCurrentMessageIndex(i + 1);
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }

    setMessages((prev) => [
      ...prev,
      {
        id: "closing",
        role: "assistant",
        content:
          "Is there anything else you'd like to know about time series forecasting or how Nixtla can help you?",
      },
    ]);

    setIsPlaying(false);
  }, [streamText, typeText]);

  const handleSuggestionClick = useCallback(
    () => openWaitlist(),
    [openWaitlist]
  );
  const handleSubmit = useCallback(() => openWaitlist(), [openWaitlist]);
  const handleModelLogoClick = useCallback(
    () => openWaitlist(),
    [openWaitlist]
  );

  const handleReset = useCallback(() => {
    cancelRef.current = true;
    placeholderCancelRef.current = true;
    setMessages([]);
    setIsPlaying(false);
    setHasStarted(false);
    setCurrentMessageIndex(0);
    setInputText("");
    setPlaceholderText("");
  }, []);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    placeholderCancelRef.current = true;
  }, []);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    setPlaceholderText("");
  }, []);

  return {
    waitlistRef,
    messages,
    isPlaying,
    hasStarted,
    inputText,
    setInputText,
    model,
    setModel,
    modelSelectorOpen,
    setModelSelectorOpen,
    placeholderText,
    textareaRef,
    selectedModel,
    handleSuggestionClick,
    handleSubmit,
    handleModelLogoClick,
    handleReset,
    handleFocus,
    handleBlur,
    playScript,
  };
};
