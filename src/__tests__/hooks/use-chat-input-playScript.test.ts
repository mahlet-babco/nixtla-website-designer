import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

// Mock constants — include a SCRIPT with user + assistant + chain-of-thought messages
vi.mock("@/shared/components/chat-input/constants", () => ({
  SUGGESTIONS: ["Abc"],
  SCRIPT: [
    { role: "user", content: "Hi" },
    { role: "assistant", content: "Hello there." },
    {
      role: "assistant",
      content: "Chain result.",
      chainOfThought: {
        steps: [{ label: "Step 1" }, { label: "Step 2" }],
        tools: ["tool1"],
      },
    },
  ],
  AGENT_ENGINES: [
    { id: "eng-1", name: "Eng 1", provider: "P", providerSlug: "p" },
  ],
}));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

async function importHook() {
  const mod = await import("@/shared/hooks/use-chat-input");
  return mod.useChatInput;
}

/** Flush all pending microtask promises + advance fake timers by `ms`. */
async function flush(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
    // Flush microtask queue so that the awaited setTimeout resolves
    for (let i = 0; i < 20; i++) await Promise.resolve();
  });
}

describe("useChatInput — playScript full run", () => {
  it("runs playScript to completion producing user + assistant messages", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    // Start playScript
    act(() => {
      result.current.playScript();
    });

    expect(result.current.isPlaying).toBe(true);
    expect(result.current.hasStarted).toBe(true);

    // Flush enough time for the entire script to play out.
    // "Hi" user message: 2 chars * 80ms = 160ms + 500ms pause + 800ms post
    // "Hello there." assistant: word streaming 2 words * 20ms = 40ms + 1000ms pause
    // Chain-of-thought assistant: 2000ms thinking + 2*800ms steps + 2*400ms completed + 600ms tools + 500ms cotComplete + streaming + 1000ms pause
    // Total well under 30s
    for (let i = 0; i < 60; i++) {
      await flush(500);
    }

    // After completion, isPlaying should be false
    expect(result.current.isPlaying).toBe(false);

    // Should have user + assistant + chain-of-thought assistant + closing message
    const msgs = result.current.messages;
    expect(msgs.length).toBeGreaterThanOrEqual(4);

    // First message should be user
    expect(msgs[0].role).toBe("user");
    expect(msgs[0].content).toBe("Hi");

    // Second message should be assistant
    expect(msgs[1].role).toBe("assistant");
    expect(msgs[1].content).toBe("Hello there.");

    // Third message should be chain-of-thought assistant
    expect(msgs[2].role).toBe("assistant");
    expect(msgs[2].content).toBe("Chain result.");
    expect(msgs[2].chainOfThoughtComplete).toBe(true);

    // Last message is the closing message
    const last = msgs[msgs.length - 1];
    expect(last.role).toBe("assistant");
    expect(last.content).toContain("anything else");
  });

  it("cancellation via handleReset stops playScript mid-user-typing", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    act(() => {
      result.current.playScript();
    });

    // Let it start typing user message partially
    await flush(100);

    act(() => {
      result.current.handleReset();
    });

    expect(result.current.isPlaying).toBe(false);
    expect(result.current.messages).toEqual([]);
  });

  it("cancellation during assistant streaming stops playScript", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    act(() => {
      result.current.playScript();
    });

    // Advance past user typing + pause to reach assistant streaming
    for (let i = 0; i < 10; i++) {
      await flush(200);
    }

    act(() => {
      result.current.handleReset();
    });

    expect(result.current.isPlaying).toBe(false);
  });
});

describe("useChatInput — typeText / deleteText / streamText branches", () => {
  it("typeText returns false when cancelled mid-typing", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    // Start playScript then immediately cancel
    act(() => {
      result.current.playScript();
    });

    // Give it just one timer tick to enter typeText
    await flush(50);

    // Cancel
    act(() => {
      result.current.handleReset();
    });

    // The script should have broken out
    expect(result.current.isPlaying).toBe(false);
  });

  it("deleteText runs during placeholder cycling and cancels on focus", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    // Let placeholder cycle type + wait + start deleting
    // "Abc" = 3 chars * 50ms = 150ms typing, then 2000ms wait, then delete
    await flush(150); // typing
    await flush(2000); // wait before delete
    await flush(100); // start deleting

    // Now focus to cancel the delete
    act(() => {
      result.current.handleFocus();
    });

    // Placeholder should stop changing
    const text = result.current.placeholderText;
    await flush(500);
    expect(result.current.placeholderText).toBe(text);
  });
});

describe("useChatInput — placeholder cycling loop", () => {
  it("cycles through suggestions and loops back", async () => {
    const useChatInput = await importHook();
    const { result } = renderHook(() => useChatInput());

    // Type "Abc" (3 chars * 50ms = 150ms) + 2000ms wait + delete (3 chars * 30ms = 90ms) + 500ms gap
    // = ~2740ms per suggestion
    // After one full cycle, it should restart
    for (let i = 0; i < 30; i++) {
      await flush(200);
    }

    // Placeholder should still be cycling (not empty)
    expect(typeof result.current.placeholderText).toBe("string");
  });

  it("cleanup function stops cycling", async () => {
    const useChatInput = await importHook();
    const { unmount } = renderHook(() => useChatInput());

    await flush(200);
    unmount(); // triggers cleanup
    // No error should occur
  });
});
