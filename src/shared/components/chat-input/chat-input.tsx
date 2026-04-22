"use client";

import { cn } from "@/shared/lib/utils";
import { RefreshCcwIcon, CheckIcon } from "lucide-react";
import { Suspense } from "react";
import {
  ModelSelector,
  ModelSelectorContent,
  ModelSelectorEmpty,
  ModelSelectorGroup,
  ModelSelectorInput,
  ModelSelectorItem,
  ModelSelectorList,
  ModelSelectorLogo,
  ModelSelectorName,
  ModelSelectorTrigger,
} from "@/shared/components/ai-elements/model-selector";
import {
  PromptInput,
  PromptInputActionMenu,
  PromptInputActionMenuTrigger,
  PromptInputActionMenuContent,
  PromptInputActionAddAttachments,
  PromptInputBody,
  PromptInputButton,
  PromptInputSpeechButton,
  PromptInputTextarea,
  PromptInputSubmit,
  PromptInputFooter,
  PromptInputTools,
} from "@/shared/components/ai-elements/prompt-input";
import { AGENT_ENGINES } from "./constants";
import ModelLogosBar from "./model-logos-bar";
import WaitlistProvider from "./waitlist-provider";
import type { ChatBotDemoAutoPlayProps } from "./types";
import { useChatInput } from "@/shared/hooks/use-chat-input";
import BlurBox from "../blur-box/blur-box";

const ChatBotDemoAutoPlay = ({
  className,
  showModelLogos = true,
  showFrame = true,
  staticPrompt = null,
  staticModelName = null,
  interactive = true,
  placeholderClassName,
  maxLines,
}: ChatBotDemoAutoPlayProps) => {
  const {
    waitlistRef,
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
  } = useChatInput();

  const displayPrompt =
    staticPrompt ||
    (!hasStarted ? placeholderText : "Ask a follow-up question...");
  const displayModelName = staticModelName || selectedModel?.name;
  const displayModelSlug = staticModelName ? null : selectedModel?.providerSlug;

  return (
    <BlurBox
      className={cn(
        "flex flex-col relative w-full h-full justify-center",
        !showFrame &&
          "border-transparent bg-transparent backdrop-blur-none p-0",
        !interactive && "pointer-events-none",
        className
      )}
    >
      {interactive && (
        <Suspense fallback={null}>
          <WaitlistProvider waitlistRef={waitlistRef} />
        </Suspense>
      )}

      <div className="gap-4 grid shrink-0 w-full">
        <div className="w-full **:data-[slot=input-group]:bg-canvas **:data-[slot=input-group]:rounded-none **:data-[slot=input-group]:border-canvas">
          <PromptInput onSubmit={handleSuggestionClick}>
            <PromptInputBody>
              <PromptInputTextarea
                placeholder={displayPrompt}
                value={staticPrompt ? "" : inputText}
                onChange={
                  interactive
                    ? (e: React.ChangeEvent<HTMLTextAreaElement>) =>
                        setInputText(e.target.value)
                    : undefined
                }
                onFocus={interactive ? handleFocus : undefined}
                onBlur={interactive ? handleBlur : undefined}
                ref={textareaRef}
                disabled={!interactive || (hasStarted && isPlaying)}
                className={cn(
                  "outline-none w-full bg-canvas md:text-sm font-mono font-light placeholder:text-ink",
                  maxLines && "overflow-hidden",
                  placeholderClassName
                )}
                style={maxLines ? { maxHeight: `${maxLines}lh` } : undefined}
              />
            </PromptInputBody>
            <PromptInputFooter className="bg-canvas">
              <PromptInputTools>
                <PromptInputActionMenu>
                  <PromptInputActionMenuTrigger variant="secondary" />
                  <PromptInputActionMenuContent className="bg-canvas">
                    <PromptInputActionAddAttachments />
                  </PromptInputActionMenuContent>
                </PromptInputActionMenu>
                <PromptInputSpeechButton
                  onTranscriptionChange={setInputText}
                  textareaRef={textareaRef}
                  variant="secondary"
                />
                <ModelSelector
                  onOpenChange={setModelSelectorOpen}
                  open={modelSelectorOpen}
                >
                  <ModelSelectorTrigger asChild>
                    <PromptInputButton variant="secondary">
                      {displayModelSlug && (
                        <ModelSelectorLogo provider={displayModelSlug} />
                      )}
                      {displayModelName && (
                        <ModelSelectorName className="font-mono text-sm font-light">
                          {displayModelName}
                        </ModelSelectorName>
                      )}
                    </PromptInputButton>
                  </ModelSelectorTrigger>
                  <ModelSelectorContent>
                    <ModelSelectorInput placeholder="Search models..." />
                    <ModelSelectorList>
                      <ModelSelectorEmpty>No models found.</ModelSelectorEmpty>
                      {["OpenAI", "Anthropic", "Google"].map((provider) => (
                        <ModelSelectorGroup heading={provider} key={provider}>
                          {AGENT_ENGINES.filter(
                            (m) => m.provider === provider
                          ).map((m) => (
                            <ModelSelectorItem
                              key={m.id}
                              onSelect={() => {
                                setModel(m.id);
                                setModelSelectorOpen(false);
                              }}
                              value={m.id}
                            >
                              <ModelSelectorLogo provider={m.providerSlug} />
                              <ModelSelectorName>{m.name}</ModelSelectorName>
                              {model === m.id && (
                                <CheckIcon className="ml-auto size-4" />
                              )}
                            </ModelSelectorItem>
                          ))}
                        </ModelSelectorGroup>
                      ))}
                    </ModelSelectorList>
                  </ModelSelectorContent>
                </ModelSelector>
                {hasStarted && (
                  <PromptInputButton onClick={handleReset} variant="secondary">
                    <RefreshCcwIcon size={16} />
                  </PromptInputButton>
                )}
              </PromptInputTools>
              <PromptInputSubmit
                disabled={hasStarted && isPlaying}
                onClick={handleSubmit}
                variant="primary"
              />
            </PromptInputFooter>
          </PromptInput>
        </div>

        {showModelLogos && (
          <div className="overflow-hidden pb-0 pt-0 w-full">
            <ModelLogosBar onModelClick={handleModelLogoClick} />
          </div>
        )}
      </div>
    </BlurBox>
  );
};

export default ChatBotDemoAutoPlay;
