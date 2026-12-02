import { col, id, now } from "../core";
/** Till entries record money handled by staff outside the application. */
export async function recordManual(
  s: any,
  order: any,
  actor: string,
  type: "collection" | "refund",
  reference: string,
) {
  await col("payments").insertOne(
    {
      _id: id(),
      order: order._id,
      location: order.quote.location,
      method: "manual",
      type,
      amount: order.quote.total,
      actor,
      reference,
      at: now(),
    },
    { session: s },
  );
}
