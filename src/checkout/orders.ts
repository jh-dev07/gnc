import { col, fail, id, now, route, str, tx } from "../core";
import { price } from "../pricing/quote";
import { move } from "../inventory/move";
import { points } from "../loyalty/ledger";
import { createHash } from "crypto";
export const fingerprint = (v: any) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
export async function place(
  s: any,
  owner: string,
  key: string,
  input: any,
  expected?: string,
) {
  const opts = { session: s };
  const old = await col("orders").findOne({ owner, key }, opts);
  if (old) return old;
  const quote = await price(owner, input, s);
  if (expected !== undefined && expected !== fingerprint(quote))
    fail("Quote changed. Review the new total.", 409);
  const _id = id();
  for (const l of quote.lines)
    await move(s, quote.location, l.sku, -l.qty, "checkout", _id);
  await points(s, owner, -quote.redeem, "redeemed", _id);
  const order = {
    _id,
    owner,
    key,
    quote,
    at: now(),
    status: "placed",
    payment: "due",
    history: [{ status: "placed", at: now() }],
  };
  await col("orders").insertOne(order, opts);
  return order;
}
route("post", "/quote", [], async (r) => {
  const quote = await price(r.owner, r.body);
  return { quote, token: fingerprint(quote) };
});
route("post", "/checkout", [], async (r) => {
  const key = str(r.body.key),
    token = str(r.body.token);
  try {
    return await tx(async (s) => {
      const existing = await col("orders").findOne(
        { owner: r.owner, key },
        { session: s },
      );
      if (existing) return existing;
      const order = await place(s, r.owner, key, r.body, token);
      await col("carts").updateOne(
        { _id: r.owner },
        { $set: { lines: [] } },
        { session: s },
      );
      return order;
    });
  } catch (e) {
    if (e.code === 11000) {
      const existing = await col("orders").findOne({ owner: r.owner, key });
      if (existing) return existing;
    }
    throw e;
  }
});
route("get", "/account", [], async (r) => {
  const result: any = {};
  for (const name of ["orders", "ledger", "tickets", "subscriptions"])
    result[name] = await col(name)
      .find({ owner: r.owner })
      .sort({ at: -1 })
      .toArray();
  return result;
});
