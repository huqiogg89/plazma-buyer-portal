"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export interface Stepper03Step {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  meta?: string;
}

interface Stepper03Props {
  steps: Stepper03Step[];
  activeStep?: number;
  onStepChange?: (index: number, step: Stepper03Step) => void;
  embedded?: boolean;
  className?: string;
}

export default function Stepper03({
  steps,
  activeStep: controlledStep,
  onStepChange,
  embedded = false,
  className,
}: Stepper03Props) {
  const [internalStep, setInternalStep] = useState(controlledStep ?? 0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (typeof controlledStep === "number") {
      setInternalStep(controlledStep);
    }
  }, [controlledStep]);

  const activeStep =
    typeof controlledStep === "number" ? controlledStep : internalStep;

  const safeCount = Math.max(steps.length, 2);
  const edgePercent = 100 / (2 * steps.length);
  const spanPercent = 100 - 2 * edgePercent;
  const progress = Math.min(1, Math.max(0, activeStep / (safeCount - 1)));
  const current = steps[activeStep] ?? steps[0];

  function selectStep(nextIndex: number) {
    const clamped = Math.max(0, Math.min(steps.length - 1, nextIndex));
    if (typeof controlledStep !== "number") {
      setInternalStep(clamped);
    }
    const target = steps[clamped];
    if (target && onStepChange) {
      onStepChange(clamped, target);
    }
  }

  return (
    <div className={cn("w-full", className)}>
      <div
        className={cn(
          "flex flex-col gap-5",
          !embedded &&
            "rounded-xl border border-border bg-background p-5 sm:p-6"
        )}
      >
        {/* Horizontal progress track + step nodes */}
        <div className="relative pt-1">
          <div
            className="pointer-events-none absolute top-[22px] h-0.5 bg-border sm:top-6"
            style={{ left: `${edgePercent}%`, right: `${edgePercent}%` }}
            aria-hidden="true"
          />
          <motion.div
            className="pointer-events-none absolute top-[22px] h-0.5 origin-left bg-primary sm:top-6"
            style={{ left: `${edgePercent}%`, right: `${edgePercent}%` }}
            initial={false}
            animate={{ scaleX: progress }}
            transition={{ type: "spring", stiffness: 160, damping: 24 }}
            aria-hidden="true"
          />
          <motion.span
            className="pointer-events-none absolute top-[23px] size-2 rounded-full bg-primary sm:top-[25px]"
            style={{ x: "-50%", y: "-50%" }}
            initial={false}
            animate={{ left: `${edgePercent + progress * spanPercent}%` }}
            transition={{ type: "spring", stiffness: 180, damping: 26 }}
            aria-hidden="true"
          />

          <div className="relative flex items-start justify-between">
            {steps.map((step, index) => {
              const isActive = index === activeStep;
              const isCompleted = index < activeStep;
              const StepIcon = step.icon;

              return (
                <div
                  key={step.id}
                  className="flex min-w-0 flex-1 flex-col items-center gap-2 px-1"
                >
                  <button
                    type="button"
                    onClick={() => selectStep(index)}
                    aria-current={isActive ? "step" : undefined}
                    aria-label={`Этап ${index + 1}: ${
                      step.title.charAt(0).toLowerCase() + step.title.slice(1)
                    }`}
                    className="group relative z-10 flex size-9 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:size-10"
                  >
                    <span
                      className={cn(
                        "absolute inset-0 rounded-full border transition-colors duration-200",
                        isCompleted || isActive
                          ? "border-primary bg-primary"
                          : "border-[var(--border-strong)] bg-background group-hover:bg-muted"
                      )}
                    />
                    {isActive && !prefersReducedMotion && (
                      <motion.span
                        className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-primary/35"
                        initial={{ scale: 1, opacity: 0.7 }}
                        animate={{
                          scale: [1, 1.32, 1],
                          opacity: [0.7, 0.15, 0.7],
                        }}
                        transition={{
                          duration: 2.2,
                          repeat: Infinity,
                          repeatType: "mirror",
                          ease: "easeInOut",
                        }}
                        aria-hidden="true"
                      />
                    )}
                    <motion.div
                      className="relative flex items-center justify-center"
                      animate={{ scale: isActive ? 1.08 : 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 320,
                        damping: 20,
                      }}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {isCompleted ? (
                          <motion.span
                            key="check"
                            initial={{ scale: 0.5, rotate: -60, opacity: 0 }}
                            animate={{ scale: 1, rotate: 0, opacity: 1 }}
                            exit={{ scale: 0.5, rotate: 60, opacity: 0 }}
                            transition={{
                              type: "spring",
                              stiffness: 380,
                              damping: 22,
                            }}
                            className="flex items-center justify-center text-primary-foreground"
                          >
                            <Check className="size-4 sm:size-5" strokeWidth={2.5} aria-hidden="true" />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="icon"
                            initial={{ scale: 0.6, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.6, opacity: 0 }}
                            transition={{
                              type: "spring",
                              stiffness: 380,
                              damping: 22,
                            }}
                            className="flex items-center justify-center"
                          >
                            <StepIcon
                              className={cn(
                                "size-4 sm:size-5",
                                isActive
                                  ? "text-primary-foreground"
                                  : "text-muted-foreground"
                              )}
                              aria-hidden="true"
                            />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  </button>

                  <span
                    className={cn(
                      "hidden text-center text-[13px] leading-snug transition-colors duration-200 md:block",
                      isActive
                        ? "font-semibold text-foreground"
                        : isCompleted
                        ? "font-medium text-foreground"
                        : "font-medium text-muted-foreground"
                    )}
                  >
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active stage detail panel */}
        {current && (
          <div className="min-h-[68px] text-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="mx-auto max-w-2xl space-y-1"
              >
                <p className="text-[16px] font-semibold text-foreground sm:text-[17px]">
                  {current.title}
                </p>
                <p className="text-pretty text-[14px] leading-relaxed text-[var(--text-secondary)]">
                  {current.description}
                </p>
                {current.meta && (
                  <p className="pt-0.5 text-[13px] text-muted-foreground">
                    {current.meta}
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        <Separator />

        {/* Stepper controls */}
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="outline"
            onClick={() => selectStep(activeStep - 1)}
            disabled={activeStep === 0}
            className="cursor-pointer"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span>Назад</span>
          </Button>
          <p className="text-[13px] font-medium tabular-nums text-muted-foreground">
            Этап {activeStep + 1} из {steps.length}
          </p>
          <Button
            onClick={() => selectStep(activeStep + 1)}
            disabled={activeStep === steps.length - 1}
            className="cursor-pointer"
          >
            <span>Далее</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
