"use client";

import { useState, useRef, useCallback } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import {
  Snippet,
  SnippetCopyButton,
  SnippetHeader,
  SnippetTabsList,
  SnippetTabsTrigger,
} from "@/shared/components/ui/snippet";
import { TabsContent } from "@/shared/components/ui/tabs";
import BlurBox from "@/shared/components/blur-box/blur-box";
import FeaturesSplit from "@/modules/features/features-split";
import type { FeatureData } from "@/shared/data/deployments-options";
import { dataDeploymentOptions } from "@/shared/data/deployments-options";

function DeploymentSnippet({ feature }: { feature: FeatureData }) {
  const [methodId, setMethodId] = useState(feature.deploymentMethods[0].id);
  const scrollRef = useRef<HTMLDivElement>(null);

  const currentCommand =
    feature.deploymentMethods.find((m) => m.id === methodId)?.command ??
    feature.deploymentMethods[0].command;

  const handleMethodChange = useCallback((id: string) => {
    setMethodId(id);
    const container = scrollRef.current;
    if (!container) return;
    const tab = container.querySelector(`[data-value="${id}"]`) as HTMLElement;
    if (tab) {
      tab.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "nearest",
      });
    }
  }, []);

  return (
    <BlurBox className="w-full max-w-xl">
      <Snippet
        key={feature.id}
        defaultValue={feature.deploymentMethods[0].id}
        value={methodId}
        onValueChange={handleMethodChange}
        className="rounded-none border-0 h-[162px] flex flex-col"
      >
        <SnippetHeader className="px-3 py-2 border-b border-border/10 bg-canvas shrink-0 items-center">
          <div
            ref={scrollRef}
            className="overflow-x-auto sm:overflow-x-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <SnippetTabsList className="bg-canvas border-0 p-0 gap-0 h-auto flex-nowrap">
              {feature.deploymentMethods.map((method) => {
                const Icon = method.icon;
                return (
                  <SnippetTabsTrigger
                    key={method.id}
                    value={method.id}
                    data-value={method.id}
                    className="gap-2 px-5 py-2 rounded-none eyebrow-sm normal-case tracking-normal
                    border-0 shadow-none ring-0 outline-none
                    focus-visible:ring-0 focus-visible:outline-none
                    data-[state=active]:bg-active-bg data-[state=active]:shadow-none data-[state=active]:border-0
                    data-[state=inactive]:opacity-100 hover:data-[state=inactive]:bg-hover
                    transition-opacity cursor-pointer"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{method.label}</span>
                  </SnippetTabsTrigger>
                );
              })}
            </SnippetTabsList>
          </div>
        </SnippetHeader>

        {feature.deploymentMethods.map((method) => (
          <TabsContent
            key={method.id}
            value={method.id}
            className="mt-0 flex-1 overflow-hidden bg-canvas flex items-center"
          >
            <div className="flex-1 px-6">
              <SyntaxHighlighter
                language="bash"
                style={oneDark}
                customStyle={{
                  margin: 0,
                  padding: 0,
                  borderRadius: 0,
                  background: "var(--color-canvas)",
                  fontSize: "0.8125rem",
                  textShadow: "none",
                }}
                codeTagProps={{ style: { fontFamily: "Supply" } }}
                wrapLines
                wrapLongLines
              >
                {method.command}
              </SyntaxHighlighter>
            </div>
            <SnippetCopyButton
              value={currentCommand}
              className="mr-4 shrink-0 opacity-50 hover:opacity-100"
            />
          </TabsContent>
        ))}
      </Snippet>
    </BlurBox>
  );
}

const DeploymentOptions = () => {
  return (
    <section>
      <div className="full-bleed">
        <FeaturesSplit
          eyebrow="Deployment Options"
          title="Deploy anywhere, your way"
          description="Choose the deployment option that best fits your infrastructure and security requirements."
          items={dataDeploymentOptions}
          className="lg:border-t"
        >
          {(feature) => (
            <DeploymentSnippet key={feature.id} feature={feature} />
          )}
        </FeaturesSplit>
      </div>
    </section>
  );
};

export default DeploymentOptions;
