import rawOrder from "@/data/order.json";

export type ItemStatus = "matched" | "pending";

export type ProcessingStage =
  | "received"
  | "sourcing"
  | "partial_offer"
  | "full_offer"
  | "shipping";

export type PaymentStatus = "not_issued" | "awaiting_payment" | "paid";

export type OrderScenarioId =
  | "received"
  | "partial_offer"
  | "full_offer"
  | "shipping";

export interface RawOrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
}

export interface RawOrder {
  number: string;
  paymentStatus: string;
  processedCount: number;
  totalCount: number;
  currency: string;
  totalKopecks: number;
  payer: {
    name: string;
    inn: string;
    kpp: string;
    address: string;
    email: string;
    isFictional: boolean;
    note: string;
  };
  invoice: {
    number: string;
    filename: string;
    url: string;
    isTraining: boolean;
    note: string;
  };
  items: RawOrderItem[];
  processingNote: string;
}

export interface TimelineStep {
  id: ProcessingStage;
  title: string;
  description: string;
  state: "completed" | "current" | "upcoming";
}

export interface ScenarioMeta {
  id: OrderScenarioId;
  label: string;
  shortLabel: string;
  badgeText: string;
}

export interface OrderViewModel {
  scenarioId: OrderScenarioId;
  isDefaultTrainingData: boolean;
  number: string;
  supplierName: string;
  payer: RawOrder["payer"];
  invoice: RawOrder["invoice"];
  processingStage: ProcessingStage;
  processingLabel: string;
  paymentStatus: PaymentStatus;
  paymentLabel: string;
  requiresBuyerAction: boolean;
  actionBadgeText: string;
  headlineSummary: string;
  nextStepText: string;
  totalDisclaimer: string;
  invoiceAvailable: boolean;
  invoiceUnavailableReason: string | null;
  processedCount: number;
  pendingCount: number;
  totalCount: number;
  totalKopecks: number;
  items: RawOrderItem[];
  timeline: TimelineStep[];
}

export const SCENARIO_OPTIONS: ScenarioMeta[] = [
  {
    id: "received",
    label: "1. Заявка принята (0 из 10)",
    shortLabel: "Принята (0/10)",
    badgeText: "Первичная проверка",
  },
  {
    id: "partial_offer",
    label: "2. Подбор поставщиков: 9 из 10 (данные order.json)",
    shortLabel: "9 из 10 · Счёт готов",
    badgeText: "Учебные данные",
  },
  {
    id: "full_offer",
    label: "3. Все позиции подобраны (10 из 10)",
    shortLabel: "Готова (10/10)",
    badgeText: "Демо-переход",
  },
  {
    id: "shipping",
    label: "4. Оплачена и передана в отгрузку",
    shortLabel: "Оплачена · Отгрузка",
    badgeText: "Демо-переход",
  },
];

const STAGE_ORDER: { id: ProcessingStage; title: string; description: string }[] = [
  {
    id: "received",
    title: "Заявка принята",
    description: "Менеджер получил номенклатуру и проверяет параметры позиций",
  },
  {
    id: "sourcing",
    title: "Подбор поставщиков",
    description: "Запрос наличия, аналогов и сроков отгрузки у поставщиков",
  },
  {
    id: "partial_offer",
    title: "Предложение и счёт",
    description: "Подобранные позиции оценены, сформирован счёт на оплату",
  },
  {
    id: "full_offer",
    title: "Полное согласование",
    description: "Закрыты все позиции заявки, итоговая сумма зафиксирована",
  },
  {
    id: "shipping",
    title: "Комплектация и отгрузка",
    description: "Оплата учтена, товар готовится к передаче со складов",
  },
];

/**
 * Formats integer kopecks to Russian ruble string using non-breaking spaces.
 * Avoids floating-point arithmetic drift.
 */
export function formatRubFromKopecks(kopecks: number | null): string {
  if (kopecks === null || Number.isNaN(kopecks)) {
    return "Цена уточняется";
  }
  const hasCents = kopecks % 100 !== 0;
  const rubles = kopecks / 100;
  const formatted = new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(rubles);
  return `${formatted}\u00A0₽`;
}

/**
 * Sums line totals strictly for matched items. Pending items with null totals
 * are intentionally excluded rather than coerced to 0.
 */
export function computeMatchedTotalKopecks(items: RawOrderItem[]): number {
  return items.reduce((acc, item) => {
    if (item.status !== "matched" || item.lineTotalKopecks === null) {
      return acc;
    }
    return acc + item.lineTotalKopecks;
  }, 0);
}

function buildTimeline(currentStage: ProcessingStage): TimelineStep[] {
  const currentIdx = STAGE_ORDER.findIndex((s) => s.id === currentStage);
  return STAGE_ORDER.map((step, idx) => ({
    ...step,
    state: idx < currentIdx ? "completed" : idx === currentIdx ? "current" : "upcoming",
  }));
}

export function getBaseOrder(): RawOrder {
  return rawOrder as RawOrder;
}

export function buildOrderViewModel(
  scenarioId: OrderScenarioId = "partial_offer"
): OrderViewModel {
  const base = getBaseOrder();
  const baseItems: RawOrderItem[] = base.items.map((item) => ({ ...item }));

  if (scenarioId === "received") {
    const items: RawOrderItem[] = baseItems.map((item) => ({
      ...item,
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
      status: "pending",
    }));
    return {
      scenarioId,
      isDefaultTrainingData: false,
      number: base.number,
      supplierName: "ООО Учебный поставщик",
      payer: base.payer,
      invoice: base.invoice,
      processingStage: "received",
      processingLabel: "Заявка принята в работу",
      paymentStatus: "not_issued",
      paymentLabel: "Счёт не выставлен",
      requiresBuyerAction: false,
      actionBadgeText: "Действий не требуется",
      headlineSummary:
        "Заявка на 10 позиций зарегистрирована в системе. Менеджер проверяет технические параметры и подбирает товары у поставщиков.",
      nextStepText:
        "Ожидайте подбора позиций. После оценки хотя бы части номенклатуры здесь появятся цены, сроки отгрузки и кнопка скачивания счёта.",
      totalDisclaimer:
        "Стоимость ещё не рассчитана: ожидается подтверждение цен и наличия от поставщиков по всем 10 позициям.",
      invoiceAvailable: false,
      invoiceUnavailableReason:
        "Счёт сформируется автоматически после оценки позиций.",
      processedCount: 0,
      pendingCount: items.length,
      totalCount: items.length,
      totalKopecks: 0,
      items,
      timeline: buildTimeline("received"),
    };
  }

  if (scenarioId === "full_offer") {
    const items: RawOrderItem[] = baseItems.map((item) => {
      if (item.id === 10) {
        const unitPriceKopecks = 145000; // 1 450 RUB demo price for 10th item
        return {
          ...item,
          supplierName: "Тройник ПВХ для наружной канализации DN160/110, 45°",
          supplierSku: "DEMO-010",
          unitPriceKopecks,
          lineTotalKopecks: unitPriceKopecks * item.quantity,
          shippingEta: "2-3 рабочих дня после оплаты",
          status: "matched",
        };
      }
      return item;
    });
    const totalKopecks = computeMatchedTotalKopecks(items);
    return {
      scenarioId,
      isDefaultTrainingData: false,
      number: base.number,
      supplierName: "ООО Учебный поставщик",
      payer: base.payer,
      invoice: base.invoice,
      processingStage: "full_offer",
      processingLabel: "Предложение полностью готово (10 из 10)",
      paymentStatus: "awaiting_payment",
      paymentLabel: "Ожидает оплаты",
      requiresBuyerAction: true,
      actionBadgeText: "Требуется оплата счёта",
      headlineSummary:
        "Подобраны и оценены все 10 позиций заявки. Счёт на полную сумму сформирован и готов к оплате.",
      nextStepText:
        "Проверьте состав предложения и сроки отгрузки, скачайте PDF-счёт и проведите оплату — после зачисления средств заказ уйдёт в комплектацию.",
      totalDisclaimer:
        "Итоговая сумма зафиксирована по всем 10 позициям заявки (включая позицию № 10 в демо-сценарии).",
      invoiceAvailable: true,
      invoiceUnavailableReason: null,
      processedCount: items.length,
      pendingCount: 0,
      totalCount: items.length,
      totalKopecks,
      items,
      timeline: buildTimeline("full_offer"),
    };
  }

  if (scenarioId === "shipping") {
    const items: RawOrderItem[] = baseItems.map((item) => {
      if (item.id === 10) {
        const unitPriceKopecks = 145000;
        return {
          ...item,
          supplierName: "Тройник ПВХ для наружной канализации DN160/110, 45°",
          supplierSku: "DEMO-010",
          unitPriceKopecks,
          lineTotalKopecks: unitPriceKopecks * item.quantity,
          shippingEta: "Передано в комплектацию (2-3 раб. дня)",
          status: "matched",
        };
      }
      return {
        ...item,
        shippingEta:
          item.shippingEta?.replace("после оплаты", "— в комплектации") ??
          "В комплектации",
      };
    });
    const totalKopecks = computeMatchedTotalKopecks(items);
    return {
      scenarioId,
      isDefaultTrainingData: false,
      number: base.number,
      supplierName: "ООО Учебный поставщик",
      payer: base.payer,
      invoice: base.invoice,
      processingStage: "shipping",
      processingLabel: "Заказ передан в комплектацию и отгрузку",
      paymentStatus: "paid",
      paymentLabel: "Оплачен",
      requiresBuyerAction: false,
      actionBadgeText: "Действий не требуется",
      headlineSummary:
        "Оплата по счёту подтверждена. Поставщики готовят товар к отгрузке: часть позиций будет готова через 2–3 рабочих дня, крупные диаметры и обратный клапан — через 5–7 рабочих дней.",
      nextStepText:
        "Ожидайте уведомления о готовности отгрузки и трек-номера или даты самовывоза.",
      totalDisclaimer:
        "Оплата учтена в полном объёме. Закрывающие документы будут переданы при отгрузке.",
      invoiceAvailable: true,
      invoiceUnavailableReason: null,
      processedCount: items.length,
      pendingCount: 0,
      totalCount: items.length,
      totalKopecks,
      items,
      timeline: buildTimeline("shipping"),
    };
  }

  // Default: partial_offer (strictly matches raw materials/order.json)
  const matchedTotal = computeMatchedTotalKopecks(baseItems);
  const processedCount = baseItems.filter((i) => i.status === "matched").length;
  const pendingCount = baseItems.length - processedCount;

  return {
    scenarioId: "partial_offer",
    isDefaultTrainingData: true,
    number: base.number,
    supplierName: "ООО Учебный поставщик",
    payer: base.payer,
    invoice: base.invoice,
    processingStage: "partial_offer",
    processingLabel: `Подобрано ${processedCount} из ${baseItems.length} позиций · 1 в работе`,
    paymentStatus: base.paymentStatus === "paid" ? "paid" : "awaiting_payment",
    paymentLabel: base.paymentStatus === "paid" ? "Оплачен" : "Не оплачен",
    requiresBuyerAction: true,
    actionBadgeText: "Проверьте подбор и счёт",
    headlineSummary:
      "Менеджер подобрал 9 из 10 позиций и подготовил предварительный счёт DEMO-853933. Позиция № 10 («Тройник DN160/110 45°», 4 шт.) находится на уточнении у поставщиков.",
    nextStepText:
      "Сверьте предложенные аналоги и сроки отгрузки. Вы можете скачать и оплатить счёт на 9 готовых позиций сейчас (чтобы зафиксировать цену и сроки) либо дождаться добавления 10-й позиции.",
    totalDisclaimer:
      "Предварительный итог рассчитан только по 9 подобранным позициям. Позиция № 10 («Тройник DN160/110 45°», 4 шт.) ещё не оценена и не включена в счёт — итоговая сумма увеличится после её подбора.",
    invoiceAvailable: true,
    invoiceUnavailableReason: null,
    processedCount,
    pendingCount,
    totalCount: baseItems.length,
    totalKopecks: matchedTotal,
    items: baseItems,
    timeline: buildTimeline("partial_offer"),
  };
}
