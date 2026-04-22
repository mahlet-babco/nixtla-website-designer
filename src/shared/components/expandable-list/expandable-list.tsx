"use client";

/**
 * ExpandableList — Animated accordion list with [id]-style indexing and badges.
 */

import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/components/ui/badge";

export interface ExpandableListItem {
  id: string;
  title: string;
  description: string;
  badges?: { id: string; label: string }[];
}

interface ExpandableListProps {
  items: ExpandableListItem[];
  className?: string;
}

export function ExpandableList({ items, className }: ExpandableListProps) {
  const [expandedId, setExpandedId] = useState(items[0]?.id ?? "");

  return (
    <div className={cn("space-y-0 full-bleed", className)}>
      {items.map((item) => {
        const isExpanded = expandedId === item.id;
        return (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="expandable-list__item"
          >
            <div className="expandable-list__hover" />

            <button
              type="button"
              onClick={() => setExpandedId(isExpanded ? "" : item.id)}
              className="expandable-list__trigger"
              aria-expanded={isExpanded}
              aria-label={isExpanded ? "Show less" : "Show more"}
              data-track-event="accordion_toggle"
              data-track-label={item.id}
            >
              <div className="expandable-list__trigger-left">
                <p className="expandable-list__result transition-colors duration-200">
                  {`[${item.id}]`}
                </p>
                <AnimatePresence mode="wait">
                  {!isExpanded && (
                    <motion.p
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="expandable-list__subtitle transition-colors duration-200"
                    >
                      {item.title}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
              <div className="expandable-list__trigger-icon">
                {isExpanded ? (
                  <Minus className="w-5 h-5 transition-colors duration-200" />
                ) : (
                  <Plus className="w-5 h-5 transition-colors duration-200" />
                )}
              </div>
            </button>

            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="expandable-list__content"
                >
                  <div className="expandable-list__content-inner">
                    <div className="expandable-list__content-layout">
                      <div className="expandable-list__content-text">
                        <motion.p
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="expandable-list__title"
                        >
                          {item.title}
                        </motion.p>
                        <motion.p
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.1 }}
                          className="expandable-list__body"
                        >
                          {item.description}
                        </motion.p>
                      </div>

                      {item.badges?.length ? (
                        <motion.div
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.2 }}
                          className="expandable-list__badges"
                        >
                          {item.badges.map((badge) => (
                            <Badge key={badge.id} variant="default">
                              {badge.label}
                            </Badge>
                          ))}
                        </motion.div>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}
