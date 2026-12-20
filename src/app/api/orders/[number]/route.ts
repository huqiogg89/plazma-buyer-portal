import { NextRequest, NextResponse } from "next/server";
import {
  buildOrderViewModel,
  OrderScenarioId,
  SCENARIO_OPTIONS,
} from "@/lib/order-logic";

const VALID_SCENARIOS = new Set<OrderScenarioId>(
  SCENARIO_OPTIONS.map((option) => option.id)
);

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ number: string }> }
) {
  const { number } = await context.params;
  if (number !== "853933") {
    return NextResponse.json(
      {
        error: `Заявка № ${number} не найдена в учебном наборе данных.`,
      },
      { status: 404 }
    );
  }

  const rawScenario = request.nextUrl.searchParams.get("scenario");
  const scenario: OrderScenarioId =
    rawScenario && VALID_SCENARIOS.has(rawScenario as OrderScenarioId)
      ? (rawScenario as OrderScenarioId)
      : "partial_offer";

  const order = buildOrderViewModel(scenario);
  return NextResponse.json(order, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
