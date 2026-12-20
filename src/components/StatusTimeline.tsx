"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FileCheck2,
  Inbox,
  Layers,
  PackageCheck,
  Search,
  type LucideIcon,
} from "lucide-react";
import type {
  OrderScenarioId,
  ProcessingStage,
  TimelineStep,
} from "@/lib/order-logic";
import Stepper03, { type Stepper03Step } from "@/components/ui/stepper-03";

interface StatusTimelineProps {
  steps: TimelineStep[];
  currentStage: ProcessingStage;
  onSelectScenario?: (scenario: OrderScenarioId) => void;
}

const STAGE_ICONS: Record<ProcessingStage, LucideIcon> = {
  received: Inbox,
  sourcing: Search,
  partial_offer: Layers,
  full_offer: FileCheck2,
  shipping: PackageCheck,
};

function mapStageToScenario(stage: ProcessingStage): OrderScenarioId {
  if (stage === "sourcing") {
    return "received";
  }
  return stage;
}

export function StatusTimeline({
  steps,
  currentStage,
  onSelectScenario,
}: StatusTimelineProps) {
  const [inspectedSourcing, setInspectedSourcing] = useState(false);

  useEffect(() => {
    if (currentStage !== "received") {
      setInspectedSourcing(false);
    }
  }, [currentStage]);

  const effectiveStage: ProcessingStage = inspectedSourcing
    ? "sourcing"
    : currentStage;

  const activeStepIndex = Math.max(
    0,
    steps.findIndex((step) => step.id === effectiveStage)
  );

  const stepperItems: Stepper03Step[] = useMemo(
    () =>
      steps.map((step) => ({
        id: step.id,
        title: step.title,
        description: step.description,
        icon: STAGE_ICONS[step.id],
        meta:
          step.id === "sourcing"
            ? "Промежуточный этап: цены по 10 позициям ещё запрашиваются у поставщиков"
            : undefined,
      })),
    [steps]
  );

  function handleStepChange(_index: number, step: Stepper03Step) {
    const stageId = step.id as ProcessingStage;
    if (stageId === "sourcing") {
      setInspectedSourcing(true);
    } else {
      setInspectedSourcing(false);
    }
    if (onSelectScenario) {
      onSelectScenario(mapStageToScenario(stageId));
    }
  }

  return (
    <div aria-label="Этапы обработки заявки">
      <Stepper03
        steps={stepperItems}
        activeStep={activeStepIndex}
        onStepChange={handleStepChange}
        embedded
      />
    </div>
  );
}
