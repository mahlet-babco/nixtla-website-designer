// @ts-nocheck
"use client";

import Image from "next/image";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/shared/lib/utils";

const SOCIAL_PROOF_LOGOS = [
  "/img/social_proof/PredictiveAnalytics_BestEstimatedROI.svg",
  "/img/social_proof/PredictiveAnalytics_BestResults.svg",
  "/img/social_proof/PredictiveAnalytics_EasiestAdmin.svg",
  "/img/social_proof/PredictiveAnalytics_EasiestToDoBusinessWith.svg",
  "/img/social_proof/PredictiveAnalytics_EasiestToUse.svg",
  "/img/social_proof/PredictiveAnalytics_HighPerformer.svg",
  "/img/social_proof/PredictiveAnalytics_MostImplementable.svg",
  "/img/social_proof/PredictiveAnalytics_UsersMostLikelyToRecommend.svg",
];

const getG2AwardName = (logo: string) =>
  "G2 Award " +
  (logo.split("/").pop() ?? "")
    .split(".")[0]
    .replace("_", " ")
    .replace(/([A-Z])/g, " $1")
    .trim()
    .replace("  ", " ");

export default function G2Medals({
  logos = SOCIAL_PROOF_LOGOS,
  chunkSize = 4,
  intervalMs = 3500,
  smBorder = false,
  animated = true,
}: {
  logos?: string[];
  chunkSize?: number;
  intervalMs?: number;
  smBorder?: boolean;
  animated?: boolean;
}) {
  const totalGroups = Math.ceil(logos.length / chunkSize);
  const [groupIndex, setGroupIndex] = useState(0);

  useEffect(() => {
    if (!animated) return;
    const timer = setInterval(() => {
      setGroupIndex((prev) => (prev + 1) % totalGroups);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [animated, totalGroups, intervalMs]);

  const staticGroup = logos.slice(0, chunkSize);
  const currentGroup = animated
    ? logos.slice(groupIndex * chunkSize, groupIndex * chunkSize + chunkSize)
    : staticGroup;

  const divideClass = smBorder
    ? "divide-x divide-border"
    : "md:divide-x md:divide-border";
  const borderClass = smBorder
    ? "border border-border"
    : "md:border md:border-border";

  if (!animated) {
    return (
      <div className={cn("overflow-hidden", borderClass)}>
        <div className={cn("flex items-stretch", divideClass)}>
          {currentGroup.map((logo, i) => (
            <div
              key={logo + i}
              className="flex flex-1 items-center justify-center py-6"
            >
              <Image
                src={logo}
                alt={getG2AwardName(logo)}
                className="h-18 w-auto object-contain"
                width={72}
                height={72}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("overflow-hidden", borderClass)}>
      <AnimatePresence mode="wait">
        <motion.div
          key={groupIndex}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: "easeInOut" }}
          className={cn("flex items-stretch", divideClass)}
        >
          {currentGroup.map((logo, i) => (
            <motion.div
              key={logo + i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: i * 0.07,
                duration: 0.35,
                ease: "easeOut",
              }}
              className="flex flex-1 items-center justify-center py-6"
            >
              <Image
                src={logo}
                alt={getG2AwardName(logo)}
                className="h-18 w-auto object-contain"
                width={72}
                height={72}
              />
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
