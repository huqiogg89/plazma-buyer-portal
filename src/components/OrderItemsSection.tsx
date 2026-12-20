"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Package,
  Search,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import {
  formatRubFromKopecks,
  type ItemStatus,
  type RawOrderItem,
} from "@/lib/order-logic";

type ItemFilter = "all" | ItemStatus;
type SortField = "id" | "status" | "total";
type SortDirection = "asc" | "desc";

interface OrderItemsSectionProps {
  items: RawOrderItem[];
  processedCount: number;
  pendingCount: number;
  totalCount: number;
  totalKopecks: number;
}

export function OrderItemsSection({
  items,
  processedCount,
  pendingCount,
  totalCount,
  totalKopecks,
}: OrderItemsSectionProps) {
  const [filter, setFilter] = useState<ItemFilter>("all");
  const [query, setQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("id");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const normalizedQuery = query.trim().toLowerCase();

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection(field === "total" ? "desc" : "asc");
    }
  }

  const visibleItems = useMemo(() => {
    const filtered = items.filter((item) => {
      if (filter !== "all" && item.status !== filter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const haystack = [
        item.clientName,
        item.supplierName ?? "",
        item.supplierSku ?? "",
        item.shippingEta ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      const dir = sortDirection === "asc" ? 1 : -1;
      if (sortField === "status") {
        if (a.status === b.status) return (a.id - b.id) * dir;
        return a.status.localeCompare(b.status) * dir;
      }
      if (sortField === "total") {
        const aTotal = a.lineTotalKopecks ?? -1;
        const bTotal = b.lineTotalKopecks ?? -1;
        if (aTotal === bTotal) return a.id - b.id;
        return (aTotal - bTotal) * dir;
      }
      return (a.id - b.id) * dir;
    });
    return sorted;
  }, [items, filter, normalizedQuery, sortField, sortDirection]);

  const filterTabs: Array<{ id: ItemFilter; label: string; count: number }> = [
    { id: "all", label: "Все", count: totalCount },
    { id: "matched", label: "Подобрано", count: processedCount },
    { id: "pending", label: "В поиске", count: pendingCount },
  ];

  const isInitialSourcing = processedCount === 0;
  const formattedTotal =
    totalKopecks === 0 && processedCount === 0
      ? "Рассчитывается"
      : formatRubFromKopecks(totalKopecks);

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) {
      return <ArrowUpDown className="size-3.5 text-muted-foreground" aria-hidden="true" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="size-3.5 text-foreground" aria-hidden="true" />
    ) : (
      <ArrowDown className="size-3.5 text-foreground" aria-hidden="true" />
    );
  }

  return (
    <section aria-labelledby="order-items-heading" className="space-y-4">
      {/* External header strip modeled on 21st.dev monochrome table */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3.5">
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground"
            aria-hidden="true"
          >
            <Package className="size-4.5" />
          </span>
          <div>
            <h2
              id="order-items-heading"
              className="text-[18px] font-semibold tracking-tight text-foreground"
            >
              Спецификация заявки
            </h2>
            <p className="text-[13px] text-muted-foreground">
              Сопоставление с каталогом поставщиков
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="text"
              inputMode="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Поиск позиции..."
              aria-label="Поиск по позициям заказа"
              className="h-9 w-full rounded-lg border border-border bg-background pr-10 pl-9 text-[16px] text-foreground placeholder:text-muted-foreground focus:border-[var(--border-strong)] focus:outline-none md:text-[13px]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Очистить поиск"
                className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover-surface"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Фильтр позиций по статусу"
            className="inline-flex rounded-lg border border-border bg-muted p-0.5"
          >
            {filterTabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`relative z-10 inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 ${
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="items-filter-pill"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      className="absolute inset-0 -z-10 rounded-md border border-border bg-background shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <span>{tab.label}</span>
                  <span className="tabular-nums text-[12px] text-muted-foreground">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Monochrome rounded table frame */}
      <div className="overflow-hidden rounded-xl border border-border bg-background">
        {visibleItems.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[15px] font-medium text-foreground">
              Позиции не найдены
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Измените поисковый запрос или сбросьте фильтр.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter("all");
                setQuery("");
              }}
              className="mt-4 inline-flex h-8 items-center rounded-md border border-border bg-background px-3 text-[13px] font-medium text-foreground hover-surface"
            >
              Сбросить
            </button>
          </div>
        ) : (
          <>
            {/* Desktop table (md+) */}
            <div className="hidden md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-muted text-[13px] font-medium text-muted-foreground">
                    <th className="w-14 px-4 py-3 font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("id")}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                      >
                        <span>№</span>
                        <SortIcon field="id" />
                      </button>
                    </th>
                    <th className="px-4 py-3 font-medium">
                      Позиция и товар поставщика
                    </th>
                    <th className="w-36 px-4 py-3 font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("status")}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                      >
                        <span>Статус</span>
                        <SortIcon field="status" />
                      </button>
                    </th>
                    <th className="w-40 px-4 py-3 text-right font-medium">
                      Кол-во и цена
                    </th>
                    <th className="w-36 px-4 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort("total")}
                        className="inline-flex cursor-pointer items-center justify-end gap-1 hover:text-foreground"
                      >
                        <span>Сумма</span>
                        <SortIcon field="total" />
                      </button>
                    </th>
                    <th className="w-44 px-4 py-3 text-right font-medium">
                      Отгрузка
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-[14px]">
                  {visibleItems.map((item) => {
                    const isPending = item.status === "pending";
                    return (
                      <tr
                        key={item.id}
                        className="transition-colors duration-100 hover-surface"
                      >
                        <td className="px-4 py-3.5 align-middle tabular-nums text-muted-foreground">
                          {item.id}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <p className="font-medium leading-snug text-foreground">
                            {item.clientName}
                          </p>
                          <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">
                            {isInitialSourcing
                              ? "Ожидает подбора поставщика и расчёта стоимости"
                              : isPending
                              ? "Ожидает подбора поставщика · не включено в счёт"
                              : `${item.supplierName}${
                                  item.supplierSku ? ` · ${item.supplierSku}` : ""
                                }`}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          {isPending ? (
                            <span
                              className={`inline-flex items-center rounded-md border border-border bg-muted px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap ${
                                isInitialSourcing
                                  ? "text-muted-foreground"
                                  : "text-foreground"
                              }`}
                            >
                              В подборе
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-md bg-primary px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap text-primary-foreground">
                              Подобрано
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right align-middle tabular-nums">
                          {isPending ? (
                            <div>
                              <span className="font-medium text-foreground">
                                {item.quantity} {item.unit}
                              </span>
                              <span className="block text-[12px] text-muted-foreground">
                                {isInitialSourcing ? "цена по запросу" : "цена уточняется"}
                              </span>
                            </div>
                          ) : (
                            <div>
                              <span className="font-medium text-foreground">
                                {item.quantity} {item.unit}
                              </span>
                              <span className="block text-[12px] text-muted-foreground">
                                по {formatRubFromKopecks(item.unitPriceKopecks)}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right align-middle tabular-nums whitespace-nowrap">
                          {isPending ? (
                            <span
                              className={`text-[13px] ${
                                isInitialSourcing
                                  ? "text-muted-foreground"
                                  : "font-medium text-foreground"
                              }`}
                            >
                              {isInitialSourcing ? "Рассчитывается" : "Цена уточняется"}
                            </span>
                          ) : (
                            <span className="font-semibold text-foreground">
                              {formatRubFromKopecks(item.lineTotalKopecks)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right align-middle text-[13px] text-muted-foreground">
                          {isInitialSourcing
                            ? "Уточняется"
                            : isPending
                            ? "После подбора"
                            : item.shippingEta}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile list (<md) */}
            <ul className="divide-y divide-border md:hidden">
              {visibleItems.map((item) => {
                const isPending = item.status === "pending";
                return (
                  <li key={item.id} className="px-4 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] tabular-nums text-muted-foreground">
                          № {item.id} · {item.quantity} {item.unit}
                        </p>
                        <h3 className="mt-0.5 text-[15px] font-medium leading-snug text-foreground">
                          {item.clientName}
                        </h3>
                      </div>
                      {isPending ? (
                        <span
                          className={`inline-flex shrink-0 items-center rounded-md border border-border bg-muted px-2 py-0.5 text-[12px] font-medium ${
                            isInitialSourcing
                              ? "text-muted-foreground"
                              : "text-foreground"
                          }`}
                        >
                          В подборе
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center rounded-md bg-primary px-2 py-0.5 text-[12px] font-semibold text-primary-foreground">
                          Подобрано
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground">
                      {isInitialSourcing
                        ? "Ожидает подбора поставщика и расчёта стоимости"
                        : isPending
                        ? "Ожидает подбора поставщика · не включено в счёт"
                        : `${item.supplierName}${
                            item.supplierSku ? ` · ${item.supplierSku}` : ""
                          }`}
                    </p>

                    <div className="mt-2.5 flex items-baseline justify-between gap-3 text-[13px] tabular-nums">
                      <span className="text-muted-foreground">
                        {isInitialSourcing
                          ? "Срок уточняется"
                          : isPending
                          ? "После подбора"
                          : `${formatRubFromKopecks(item.unitPriceKopecks)} · ${item.shippingEta}`}
                      </span>
                      <span
                        className={
                          isPending
                            ? isInitialSourcing
                              ? "text-muted-foreground"
                              : "font-medium text-foreground"
                            : "text-[15px] font-semibold text-foreground"
                        }
                      >
                        {isInitialSourcing
                          ? "Рассчитывается"
                          : isPending
                          ? "Цена уточняется"
                          : formatRubFromKopecks(item.lineTotalKopecks)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {/* Monochrome footer strip */}
        <div className="flex flex-col gap-2 border-t border-border bg-muted px-4 py-3 text-[13px] sm:flex-row sm:items-center sm:justify-between">
          <span className="tabular-nums text-muted-foreground">
            Показано <strong className="font-medium text-foreground">{visibleItems.length}</strong> из {totalCount} позиций
          </span>
          <span className="tabular-nums text-muted-foreground">
            {pendingCount > 0 ? "Предварительный итог: " : "Итого: "}
            <strong className="font-semibold text-foreground">{formattedTotal}</strong>
          </span>
        </div>
      </div>
    </section>
  );
}
