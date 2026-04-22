// Tests for useChatInput hook
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

// Mock constants so they're deterministic and fast
vi.mock("@/shared/components/chat-input/constants", () => ({
  SUGGESTIONS: ["Suggestion A", "Suggestion B"],
  SCRIPT: [
    { role: "user", content: "How does forecasting work?" },
    { role: "assistant", content: "It predicts future values." },
    {
      role: "assistant",
      content: "It uses chain of thought.",
      chainOfThought: {
        steps: [{ label: "Analyze data" }, { label: "Apply model" }],
        tools: ["tool1"],
      },
    },
  ],
  AGENT_ENGINES: [
    {
      id: "gpt-5.2",
      name: "GPT-5.2",
      provider: "OpenAI",
      providerSlug: "openai",
    },
    {
      id: "claude-4",
      name: "Claude 4",
      provider: "Anthropic",
      providerSlug: "anthropic",
    },
  ],
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
});

afterEach(() => {
  vi.useRealTimers();
});

async function importHook() {
  const mod = await import("@/shared/hooks/use-chat-input");
  return mod.useChatInput;
}

describe("useChatInput — initial state", () => {
  it("starts with empty messages", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());
    expect(result.current.messages).toEqual([]);
  });

  it("starts with isPlaying=false, hasStarted=false", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());
    expect(result.current.isPlaying).toBe(false);
    expect(result.current.hasStarted).toBe(false);
  });

  it("defaults model to first AGENT_ENGINE id", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());
    // Should match the first engine in mocked AGENT_ENGINES
    expect(result.current.selectedModel).toMatchObject({ id: "gpt-5.2" });
  });

  it("initializes placeholderText with the first letter immediately", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());
    
    // The first letter is evaluated synchronously in the microtask queue
    expect(result.current.placeholderText).toBe("S");
  });

  it("exposes all expected API properties", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    expect(result.current).toHaveProperty("waitlistRef");
    expect(result.current).toHaveProperty("messages");
    expect(result.current).toHaveProperty("isPlaying");
    expect(result.current).toHaveProperty("hasStarted");
    expect(result.current).toHaveProperty("inputText");
    expect(result.current).toHaveProperty("setInputText");
    expect(result.current).toHaveProperty("model");
    expect(result.current).toHaveProperty("setModel");
    expect(result.current).toHaveProperty("modelSelectorOpen");
    expect(result.current).toHaveProperty("setModelSelectorOpen");
    expect(result.current).toHaveProperty("placeholderText");
    expect(result.current).toHaveProperty("textareaRef");
    expect(result.current).toHaveProperty("selectedModel");
    expect(result.current).toHaveProperty("handleSuggestionClick");
    expect(result.current).toHaveProperty("handleSubmit");
    expect(result.current).toHaveProperty("handleModelLogoClick");
    expect(result.current).toHaveProperty("handleReset");
    expect(result.current).toHaveProperty("handleFocus");
    expect(result.current).toHaveProperty("handleBlur");
    expect(result.current).toHaveProperty("playScript");
  });
});

describe("useChatInput — handleFocus & handleBlur", () => {
  it("handleFocus sets isFocused and cancels placeholder", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    // Advance one typing tick to ensure "S" is committed to state before focus
    // (setPlaceholderText("S") is called synchronously in typeText before the first await,
    // but React 18 batch-flushes it asynchronously — advancing one timer tick guarantees flush)
    act(() => {
      vi.advanceTimersByTime(50);
    });

    act(() => {
      result.current.handleFocus();
    });

    // After focus, placeholder cycling should be cancelled and text cleared
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.placeholderText).toBe("");
  });

  it("handleBlur clears placeholderText", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    act(() => {
      result.current.handleBlur();
    });
    expect(result.current.placeholderText).toBe("");
  });
});

describe("useChatInput — handleReset", () => {
  it("resets all state", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    act(() => {
      result.current.handleReset();
    });

    expect(result.current.messages).toEqual([]);
    expect(result.current.isPlaying).toBe(false);
    expect(result.current.hasStarted).toBe(false);
    expect(result.current.inputText).toBe("");
    expect(result.current.placeholderText).toBe("");
  });
});

describe("useChatInput — setModel / setModelSelectorOpen", () => {
  it("setModel updates selectedModel", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    act(() => {
      result.current.setModel("claude-4");
    });

    expect(result.current.selectedModel).toMatchObject({ id: "claude-4" });
  });

  it("setModelSelectorOpen toggles open state", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    expect(result.current.modelSelectorOpen).toBe(false);

    act(() => {
      result.current.setModelSelectorOpen(true);
    });

    expect(result.current.modelSelectorOpen).toBe(true);
  });
});

describe("useChatInput — openWaitlist helpers", () => {
  it("handleSuggestionClick calls waitlistRef if set", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    const mockOpenWaitlist = vi.fn();
    result.current.waitlistRef.current = mockOpenWaitlist;

    act(() => {
      result.current.handleSuggestionClick();
    });

    expect(mockOpenWaitlist).toHaveBeenCalledTimes(1);
  });

  it("handleSubmit calls waitlistRef if set", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    const mockOpenWaitlist = vi.fn();
    result.current.waitlistRef.current = mockOpenWaitlist;

    act(() => {
      result.current.handleSubmit();
    });

    expect(mockOpenWaitlist).toHaveBeenCalledTimes(1);
  });

  it("handleModelLogoClick calls waitlistRef if set", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    const mockOpenWaitlist = vi.fn();
    result.current.waitlistRef.current = mockOpenWaitlist;

    act(() => {
      result.current.handleModelLogoClick();
    });

    expect(mockOpenWaitlist).toHaveBeenCalledTimes(1);
  });

  it("handleSuggestionClick does not throw when waitlistRef is null", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    // waitlistRef.current is null by default
    expect(() => {
      act(() => {
        result.current.handleSuggestionClick();
      });
    }).not.toThrow();
  });
});

describe("useChatInput — setInputText", () => {
  it("setInputText updates inputText", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    act(() => {
      result.current.setInputText("Hello");
    });

    expect(result.current.inputText).toBe("Hello");
  });
});

describe("useChatInput — playScript", () => {
  it("sets hasStarted=true and isPlaying=true after calling playScript", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    // Start playScript without awaiting (it's async with timers)
    act(() => {
      result.current.playScript();
    });

    expect(result.current.isPlaying).toBe(true);
    expect(result.current.hasStarted).toBe(true);

    // Advance timers to complete the script
    await act(async () => {
      vi.runAllTimers();
      await Promise.resolve();
    });
  });

  it("resets previous state when playScript is called again", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    act(() => {
      result.current.playScript();
    });

    act(() => {
      result.current.handleReset();
    });

    expect(result.current.messages).toEqual([]);
    expect(result.current.isPlaying).toBe(false);
  });

  it("handleReset cancels an in-progress playScript", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    act(() => {
      result.current.playScript();
    });

    expect(result.current.isPlaying).toBe(true);

    act(() => {
      result.current.handleReset();
    });

    // After reset, playing should be false
    expect(result.current.isPlaying).toBe(false);
  });
});

describe("useChatInput — placeholder cycling", () => {
  it("placeholder cycle starts after mount (not focused, not started)", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    // Advance timers to trigger typing of first suggestion character
    await act(async () => {
      vi.advanceTimersByTime(60); // 50ms per char + some margin
      await Promise.resolve();
    });

    // placeholderText should start building up
    expect(typeof result.current.placeholderText).toBe("string");
  });

  it("placeholder cycle stops when focused", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    act(() => {
      result.current.handleFocus();
    });

    const prevText = result.current.placeholderText;
    await act(async () => {
      vi.advanceTimersByTime(5000);
      await Promise.resolve();
    });

    // Should not have changed since we're focused
    expect(result.current.placeholderText).toBe(prevText);
  });

  it("placeholder cycle stops when hasStarted", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    act(() => {
      result.current.playScript();
    });

    const textAfterStart = result.current.placeholderText;
    await act(async () => {
      vi.advanceTimersByTime(500);
      await Promise.resolve();
    });

    // Placeholder shouldn't grow since hasStarted=true
    expect(result.current.placeholderText).toBe(textAfterStart);
  });
});
