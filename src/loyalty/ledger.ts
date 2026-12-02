import { col, id, now, route, shopper, tx } from "../core";
export async function points(
  s: any,
  owner: string,
  delta: number,
  reason: string,
  reference: string,
) {
  if (!delta) return;
  await col("users").updateOne(
    { _id: owner },
    { $inc: { points: delta } },
    { session: s },
  );
  await col("ledger").insertOne(
    { _id: id(), owner, delta, reason, reference, at: now() },
    { session: s },
  );
}
route("post", "/membership", shopper, async (r) =>
  tx(async (s) => {
    const o = { session: s };
    const u = await col("users").findOne({ _id: r.owner }, o);
    const cfg = await col("settings").findOne({ _id: "membership" }, o);
    if (u.expires && Date.parse(u.expires) > Date.now() + 30 * 86400000)
      throw Object.assign(new Error("Renewal opens 30 days before expiry"), {
        status: 400,
      });
    const expires = new Date(
      Math.max(Date.now(), Date.parse(u.expires) || 0) +
        cfg.duration * 86400000,
    ).toISOString();
    await col("users").updateOne({ _id: r.owner }, { $set: { expires } }, o);
    return { expires };
  }),
);
