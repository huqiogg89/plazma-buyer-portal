"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Info } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { OrderViewModel } from "@/lib/order-logic";

interface OrderHoverCardProps {
  order: OrderViewModel;
}

function getHoverProcessingLabel(order: OrderViewModel): string {
  switch (order.processingStage) {
    case "received":
    case "sourcing":
      return "Принята в работу";
    case "partial_offer":
      return "Частичный подбор";
    case "full_offer":
      return "Все позиции готовы";
    case "shipping":
      return "Комплектация и отгрузка";
  }
}

function getHoverPaymentLabel(order: OrderViewModel): string {
  switch (order.paymentStatus) {
    case "not_issued":
      return "Счёт не выставлен";
    case "paid":
      return "Счёт оплачен";
    case "awaiting_payment":
      return order.processingStage === "partial_offer"
        ? "Не оплачен"
        : "Ожидает оплаты";
  }
}

function getHoverActionLabel(order: OrderViewModel): string {
  if (!order.requiresBuyerAction) {
    return "Действий не требуется";
  }
  return order.processingStage === "full_offer"
    ? "Оплатите счёт"
    : "Проверьте подбор и счёт";
}

export function OrderHoverCard({ order }: OrderHoverCardProps) {
  const [hoverOpen, setHoverOpen] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardId = useId();

  const open = hoverOpen || pinnedOpen;

  function clearCloseTimer() {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function handleHoverEnter() {
    clearCloseTimer();
    setHoverOpen(true);
  }

  function handleHoverLeave() {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setHoverOpen(false);
    }, 140);
  }

  function handleTriggerClick() {
    clearCloseTimer();
    if (pinnedOpen) {
      setPinnedOpen(false);
      setHoverOpen(false);
    } else {
      setPinnedOpen(true);
    }
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPinnedOpen(false);
        setHoverOpen(false);
      }
    }
    function handleOutsidePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setPinnedOpen(false);
        setHoverOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => {
      clearCloseTimer();
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
    };
  }, []);

  const rows = [
    {
      badge: "Обработка",
      label: getHoverProcessingLabel(order),
      meta: `${order.processedCount} из ${order.totalCount}`,
    },
    {
      badge: "Оплата",
      label: getHoverPaymentLabel(order),
      meta: order.invoiceAvailable ? order.invoice.number : "Нет счёта",
    },
    {
      badge: "Действие",
      label: getHoverActionLabel(order),
      meta: order.requiresBuyerAction
        ? "Ждёт вас"
        : order.processingStage === "shipping"
        ? "Готово"
        : "Ждём ответ",
    },
  ];

  return (
    <div
      ref={containerRef}
      className="relative inline-block max-w-full"
      onMouseEnter={handleHoverEnter}
      onMouseLeave={handleHoverLeave}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={cardId}
        onClick={handleTriggerClick}
        onFocus={handleHoverEnter}
        onBlur={(event) => {
          if (!containerRef.current?.contains(event.relatedTarget as Node)) {
            handleHoverLeave();
          }
        }}
        className="group inline-flex max-w-full cursor-pointer items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <h1
          id="order-title"
          className="text-[28px] font-bold tracking-tight tabular-nums text-foreground underline decoration-[var(--border-strong)] decoration-dotted underline-offset-[6px] transition-colors group-hover:decoration-foreground sm:text-[34px]"
        >
          Заявка № {order.number}
        </h1>
        <span
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground transition-colors group-hover:border-[var(--border-strong)] group-hover:text-foreground"
          aria-hidden="true"
        >
          <Info className="size-3.5" />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={cardId}
            role="dialog"
            aria-label="Подробная сводка по статусам и учебным данным заявки"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onMouseEnter={handleHoverEnter}
            onMouseLeave={handleHoverLeave}
            className="absolute top-full left-0 z-50 mt-2.5 w-[min(300px,calc(100vw-4.75rem))] rounded-xl border border-border bg-[var(--bg-surface)] p-3.5 shadow-xl sm:w-[420px] sm:p-4"
          >
            {/* Top caret pointer */}
            <span
              className="pointer-events-none absolute -top-[6px] left-7 size-3 rotate-45 border-t border-l border-border bg-[var(--bg-surface)]"
              aria-hidden="true"
            />

            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-medium text-muted-foreground">
                Сводка по заявке № {order.number}
              </p>
              <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                {order.invoice.number}
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {rows.map((row) => (
                <div
                  key={row.badge}
                  className="flex flex-col gap-1 text-[13px] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex w-[78px] shrink-0 justify-center rounded-md bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                      {row.badge}
                    </span>
                    <span className="font-medium leading-snug text-foreground">
                      {row.label}
                    </span>
                  </div>
                  <span className="shrink-0 pl-[88px] font-mono text-[12px] tabular-nums text-muted-foreground sm:pl-0">
                    {row.meta}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3.5 border-t border-border pt-2.5 text-[12px] leading-relaxed text-muted-foreground">
              Учебные реквизиты и демонстрационный счёт не предназначены для
              реальных платежей.
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
