import { col, fail, id, now, route, shopper, str, num, tx } from "../core";
import { price } from "../pricing/quote";
import { place } from "../checkout/orders";
const DAY = 86400000;
route("post", "/subscriptions", shopper, async (r) => {
  const days = num(r.body.days, 7, 90),
    input = { ...r.body, redeem: 0, coupon: "" };
  const first = r.body.first
    ? Date.parse(str(r.body.first) + "T12:00:00Z")
    : Date.now() + days * DAY;
  if (!Number.isFinite(first) || first <= Date.now())
    fail("Choose a future first shipment date");
  await price(r.owner, input);
  await col("subscriptions").insertOne({
    _id: id(),
    owner: r.owner,
    input,
    days,
    next: new Date(first).toISOString(),
    state: "active",
    at: now(),
  });
});
route("post", "/subscriptions/:id", shopper, async (r) =>
  tx(async (s) => {
    const opt = { session: s },
      q = { _id: r.params.id, owner: r.owner },
      sub = await col("subscriptions").findOne(q, opt);
    if (!sub || sub.state === "cancelled") fail("Subscription unavailable");
    const a = str(r.body.action);
    const update: any = { retry: "", error: "" };
    if (a === "skip" && sub.state === "active")
      update.next = new Date(
        Math.max(Date.now(), Date.parse(sub.next)) + sub.days * DAY,
      ).toISOString();
    else if (a === "pause" && sub.state === "active") update.state = "paused";
    else if (a === "resume" && sub.state === "paused") {
      update.state = "active";
      update.next = new Date(Date.now() + sub.days * DAY).toISOString();
    } else if (a === "cancel") update.state = "cancelled";
    else fail("Action unavailable");
    await col("subscriptions").updateOne(q, { $set: update }, opt);
  }),
);
export async function renew() {
  const time = now(),
    due = await col("subscriptions")
      .find({
        state: "active",
        next: { $lte: time },
        $or: [{ retry: { $exists: false } }, { retry: { $lte: time } }],
      })
      .limit(100)
      .toArray();
  for (const sub of due) {
    const q = { _id: sub._id, state: "active", next: sub.next };
    try {
      await tx(async (s) => {
        const current = await col("subscriptions").findOne(q, { session: s });
        if (!current) return;
        await place(
          s,
          sub.owner,
          "renew/" + sub._id + "/" + sub.next,
          sub.input,
        );
        await col("subscriptions").updateOne(
          q,
          {
            $set: {
              next: new Date(Date.now() + sub.days * DAY).toISOString(),
              error: "",
              retry: "",
            },
          },
          { session: s },
        );
      });
    } catch (e) {
      await col("subscriptions").updateOne(q, {
        $set: {
          error: e.message,
          retry: new Date(Date.now() + 3600000).toISOString(),
        },
      });
    }
  }
}
