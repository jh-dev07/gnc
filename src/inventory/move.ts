import { col, fail, id, now } from "../core";
export async function move(
  s: any,
  location: string,
  sku: string,
  delta: number,
  reason: string,
  reference: string,
) {
  const opts = { session: s };
  const key = location + "/" + sku;
  if (delta > 0)
    await col("stock").updateOne(
      { _id: key },
      { $inc: { qty: delta }, $set: { location, sku } },
      { ...opts, upsert: true },
    );
  else if (
    !(
      await col("stock").updateOne(
        { _id: key, qty: { $gte: -delta } },
        { $inc: { qty: delta } },
        opts,
      )
    ).modifiedCount
  )
    fail("Insufficient stock for " + sku, 409);
  await col("movements").insertOne(
    { _id: id(), location, sku, delta, reason, reference, at: now() },
    opts,
  );
}
