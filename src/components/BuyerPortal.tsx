"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Moon,
  Sun,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  buildOrderViewModel,
  formatRubFromKopecks,
  type OrderScenarioId,
  type OrderViewModel,
} from "@/lib/order-logic";
import { OrderItemsSection } from "./OrderItemsSection";
import { StatusTimeline } from "./StatusTimeline";
import { OrderHoverCard } from "./ui/order-hover-card";

interface BuyerPortalProps {
  initialOrder: OrderViewModel;
}

type ThemeMode = "light" | "dark";

function lowerFirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toLowerCase() + value.slice(1);
}

export function BuyerPortal({ initialOrder }: BuyerPortalProps) {
  const [order, setOrder] = useState<OrderViewModel>(initialOrder);
  const [activeScenario, setActiveScenario] = useState<OrderScenarioId>(
    initialOrder.scenarioId
  );
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [loadNotice, setLoadNotice] = useState<string | null>(null);
  const [copiedInn, setCopiedInn] = useState(false);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
  }, []);

  function toggleTheme() {
    const nextTheme: ThemeMode = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(nextTheme);
    try {
      localStorage.setItem("plazma-theme", nextTheme);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  async function handleScenarioChange(nextScenario: OrderScenarioId) {
    if (nextScenario === activeScenario) return;
    setActiveScenario(nextScenario);
    setLoadNotice(null);

    try {
      const response = await fetch(
        `/api/orders/${order.number}?scenario=${encodeURIComponent(nextScenario)}`,
        { cache: "no-store" }
      );
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const nextModel = (await response.json()) as OrderViewModel;
      setOrder(nextModel);
    } catch {
      setOrder(buildOrderViewModel(nextScenario));
      setLoadNotice(
        "Сервер временно недоступен — показаны локальные учебные данные сценария."
      );
    }
  }

  async function handleCopyInn() {
    try {
      await navigator.clipboard.writeText(
        `ИНН ${order.payer.inn}, КПП ${order.payer.kpp}`
      );
      setCopiedInn(true);
      window.setTimeout(() => setCopiedInn(false), 1800);
    } catch {
      // Ignore clipboard failures in non-secure contexts
    }
  }

  const totalText =
    order.totalKopecks === 0 && order.processedCount === 0
      ? "Рассчитывается"
      : formatRubFromKopecks(order.totalKopecks);

  const completionPercent = Math.round(
    (order.processedCount / order.totalCount) * 100
  );

  const compactSummary =
    order.processedCount === 0
      ? "Подбираем поставщиков и цены по 10 позициям заявки."
      : order.pendingCount > 0
      ? `Счёт ${order.invoice.number} готов на ${order.processedCount} из ${order.totalCount} позиций; № 10 уточняется.`
      : order.paymentStatus === "paid"
      ? `Оплата учтена, товар комплектуется по 10 из 10 позициям.`
      : `Все ${order.totalCount} позиций согласованы и включены в счёт ${order.invoice.number}.`;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-[var(--bg-canvas)] text-foreground">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-[16px] font-bold text-primary-foreground">
                П
              </span>
              <div className="min-w-0">
                <span className="block truncate text-[17px] font-semibold leading-tight tracking-tight text-foreground sm:text-[19px]">
                  Кабинет покупателя
                </span>
                <span className="block text-[11px] font-medium text-muted-foreground sm:hidden">
                  Учебный прототип
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden rounded-md border border-border bg-muted px-2.5 py-1 text-[13px] font-medium text-muted-foreground sm:inline-flex">
                Учебный прототип
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === "light"
                    ? "Включить тёмную тему"
                    : "Включить светлую тему"
                }
                title={theme === "light" ? "Включить тёмную тему" : "Включить светлую тему"}
                className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover-surface"
              >
                {theme === "light" ? (
                  <Moon className="size-5" aria-hidden="true" />
                ) : (
                  <Sun className="size-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1200px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          {loadNotice && (
            <div
              role="status"
              className="rounded-lg border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-4 py-3 text-[13px] text-[var(--status-warn-fg)]"
            >
              {loadNotice}
            </div>
          )}

          {/* Hero + Stepper03 sheet */}
          <section
            aria-labelledby="order-title"
            className="rounded-xl border border-border bg-background"
          >
            <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
              <div className="min-w-0 space-y-2.5">
                <OrderHoverCard order={order} />

                {/* Calm inline separation of Processing vs Payment (no colored tag spam) */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="size-1.5 rounded-full bg-foreground"
                      aria-hidden="true"
                    />
                    <span>
                      Обработка:{" "}
                      <strong className="font-medium text-foreground">
                        {lowerFirst(order.processingLabel)}
                      </strong>
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span
                      className={`size-1.5 rounded-full ${
                        order.paymentStatus === "paid"
                          ? "bg-[var(--status-ok-dot)]"
                          : order.paymentStatus === "awaiting_payment"
                          ? "bg-[var(--status-warn-dot)]"
                          : "bg-muted-foreground"
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      Оплата:{" "}
                      <strong className="font-medium text-foreground">
                        {lowerFirst(order.paymentLabel)}
                      </strong>
                    </span>
                  </span>
                </div>

                {/* Fixed min-height keeps layout rock-steady while stepping */}
                <div className="min-h-[24px] pt-0.5">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                      key={order.scenarioId}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.14 }}
                      className="text-[14px] leading-relaxed text-muted-foreground"
                    >
                      {compactSummary}
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>

              {/* Invoice actions */}
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {order.invoiceAvailable ? (
                  <>
                    <motion.a
                      whileTap={{ scale: 0.97 }}
                      href={`/api/orders/${order.number}/invoice`}
                      download={order.invoice.filename}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-[var(--cta-hover)] whitespace-nowrap"
                    >
                      <Download className="size-4 shrink-0" aria-hidden="true" />
                      <span>Скачать счёт {order.invoice.number}</span>
                    </motion.a>
                    <a
                      href={`/api/orders/${order.number}/invoice?disposition=inline`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-[13px] font-medium text-foreground hover-surface whitespace-nowrap"
                    >
                      <ExternalLink
                        className="size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span>Открыть PDF</span>
                    </a>
                  </>
                ) : (
                  <span className="inline-flex h-10 items-center rounded-lg border border-border bg-muted px-3.5 text-[13px] text-muted-foreground">
                    Счёт появится после оценки позиций
                  </span>
                )}
              </div>
            </div>

            <div className="border-t border-border px-5 py-6 sm:px-6">
              <StatusTimeline
                steps={order.timeline}
                currentStage={order.processingStage}
                onSelectScenario={handleScenarioChange}
              />
            </div>
          </section>

          {/* Compact 2-column total (left) & details (right) sheet */}
          <section
            aria-label="Сумма и реквизиты заявки"
            className="grid grid-cols-1 rounded-xl border border-border bg-background lg:grid-cols-12"
          >
            {/* Left: compact financial KPI */}
            <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5 lg:border-r lg:border-border">
              <div>
                <div className="flex items-center justify-between gap-3 text-[13px] text-muted-foreground">
                  <span>
                    {order.pendingCount > 0 && order.processedCount > 0
                      ? `Предварительно (${order.processedCount} из ${order.totalCount})`
                      : order.processedCount === 0
                      ? "Оценка стоимости"
                      : `Итого (${order.totalCount} из ${order.totalCount})`}
                  </span>
                  <span className="font-mono tabular-nums text-foreground">
                    {order.processedCount}/{order.totalCount}
                  </span>
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={totalText}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    className="mt-1.5 text-[32px] font-bold leading-none tracking-tight tabular-nums text-foreground"
                  >
                    {totalText}
                  </motion.p>
                </AnimatePresence>

                <div
                  className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]"
                  role="progressbar"
                  aria-valuenow={order.processedCount}
                  aria-valuemin={0}
                  aria-valuemax={order.totalCount}
                >
                  <motion.div
                    className="h-full origin-left rounded-full bg-foreground"
                    initial={false}
                    animate={{ scaleX: completionPercent / 100 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>

              <p className="mt-3 min-h-[20px] text-[12px] leading-snug text-muted-foreground">
                {order.pendingCount > 0 && order.processedCount > 0
                  ? "Позиция № 10 в подборе — сумма вырастет после её оценки."
                  : order.processedCount === 0
                  ? "Итоговая сумма появится после ответа поставщиков."
                  : "Все позиции учтены; сумма зафиксирована."}
              </p>
            </div>

            {/* Right: compact key-value requisites */}
            <div className="border-t border-border p-5 sm:p-6 lg:col-span-7 lg:border-t-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-foreground">
                  Реквизиты сторон
                </h2>
                <button
                  type="button"
                  onClick={handleCopyInn}
                  className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-[12px] font-medium whitespace-nowrap text-[var(--text-secondary)] hover-surface"
                >
                  {copiedInn ? (
                    <>
                      <Check
                        className="size-3.5 text-[var(--status-ok-dot)]"
                        aria-hidden="true"
                      />
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" aria-hidden="true" />
                      <span>Копировать ИНН</span>
                    </>
                  )}
                </button>
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-[13px] sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Покупатель</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {order.payer.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Поставщик</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {order.supplierName}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">ИНН / КПП</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-foreground">
                    {order.payer.inn} / {order.payer.kpp}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Почта и адрес</dt>
                  <dd className="mt-0.5 text-foreground">
                    {order.payer.email} · {order.payer.address}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Bottom monochrome specification table */}
          <OrderItemsSection
            items={order.items}
            processedCount={order.processedCount}
            pendingCount={order.pendingCount}
            totalCount={order.totalCount}
            totalKopecks={order.totalKopecks}
          />

          <footer className="flex flex-col gap-3 border-t border-border pt-4 pb-2 text-[12px] leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>
              Учебный прототип: реквизиты плательщика, поставщика и счёт{" "}
              <span className="font-mono">{order.invoice.number}</span> созданы
              для демонстрации и не предназначены для реальных платежей.
            </p>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <span>
                Разработчик —{" "}
                <strong className="font-medium text-foreground">PQP</strong>
              </span>
              <a
                href="https://t.me/oooo12345oooo"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram разработчика PQP: @oooo12345oooo"
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-[12px] font-medium text-foreground transition-colors hover-surface whitespace-nowrap"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-3.5 shrink-0 fill-current"
                  aria-hidden="true"
                >
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                </svg>
                <span>@oooo12345oooo</span>
              </a>
            </div>
          </footer>
        </main>
      </div>
    </MotionConfig>
  );
}
