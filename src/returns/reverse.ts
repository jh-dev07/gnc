import { move } from "../inventory/move";
import { points } from "../loyalty/ledger";
export async function release(
  s: any,
  order: any,
  reason: "approve" | "cancel",
) {
  for (const line of order.quote.lines)
    await move(s, order.quote.location, line.sku, line.qty, reason, order._id);
  await points(
    s,
    order.owner,
    order.quote.redeem,
    "redemption reversed",
    order._id,
  );
  if (reason === "approve")
    await points(
      s,
      order.owner,
      -order.quote.earn,
      "earned points reversed",
      order._id,
    );
}
