import { describe, expect, it } from "vitest";
import {
  buildOrderViewModel,
  computeMatchedTotalKopecks,
  formatRubFromKopecks,
  getBaseOrder,
} from "../src/lib/order-logic";

describe("order-logic", () => {
  it("matches exact totals and counts from order.json", () => {
    const raw = getBaseOrder();
    const vm = buildOrderViewModel("partial_offer");

    expect(vm.number).toBe("853933");
    expect(vm.totalCount).toBe(10);
    expect(vm.processedCount).toBe(9);
    expect(vm.pendingCount).toBe(1);
    expect(vm.totalKopecks).toBe(raw.totalKopecks);
    expect(vm.totalKopecks).toBe(13178600);
    expect(computeMatchedTotalKopecks(vm.items)).toBe(13178600);
    expect(formatRubFromKopecks(vm.totalKopecks)).toBe("131\u00A0786\u00A0₽");
  });

  it("keeps pending item unpriced without coercing null to zero", () => {
    const vm = buildOrderViewModel("partial_offer");
    const pendingItem = vm.items.find((item) => item.id === 10);

    expect(pendingItem).toBeDefined();
    expect(pendingItem?.status).toBe("pending");
    expect(pendingItem?.unitPriceKopecks).toBeNull();
    expect(pendingItem?.lineTotalKopecks).toBeNull();
    expect(formatRubFromKopecks(pendingItem?.lineTotalKopecks ?? null)).toBe(
      "Цена уточняется"
    );
  });

  it("formats kopecks cleanly with and without fractional part", () => {
    expect(formatRubFromKopecks(203800)).toBe("2\u00A0038\u00A0₽");
    expect(formatRubFromKopecks(13178650)).toBe("131\u00A0786,50\u00A0₽");
    expect(formatRubFromKopecks(0)).toBe("0\u00A0₽");
  });

  it("separates processing stage and payment status across all scenarios", () => {
    const received = buildOrderViewModel("received");
    expect(received.processingStage).toBe("received");
    expect(received.paymentStatus).toBe("not_issued");
    expect(received.invoiceAvailable).toBe(false);
    expect(received.totalKopecks).toBe(0);

    const fullOffer = buildOrderViewModel("full_offer");
    expect(fullOffer.processingStage).toBe("full_offer");
    expect(fullOffer.paymentStatus).toBe("awaiting_payment");
    expect(fullOffer.pendingCount).toBe(0);
    expect(fullOffer.totalKopecks).toBeGreaterThan(13178600);

    const shipping = buildOrderViewModel("shipping");
    expect(shipping.processingStage).toBe("shipping");
    expect(shipping.paymentStatus).toBe("paid");
    expect(shipping.requiresBuyerAction).toBe(false);
  });
});
