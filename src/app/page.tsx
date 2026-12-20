import { buildOrderViewModel } from "@/lib/order-logic";
import { BuyerPortal } from "@/components/BuyerPortal";

export default function HomePage() {
  const initialOrder = buildOrderViewModel("partial_offer");
  return <BuyerPortal initialOrder={initialOrder} />;
}
