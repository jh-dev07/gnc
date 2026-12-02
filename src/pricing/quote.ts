import { col, fail, num, str } from "../core";
import { lines } from "../catalog/routes";
export async function price(owner: string, input: any, session?: any) {
  const opt = { session },
    cart = lines(input.lines);
  if (!cart.length) fail("Your bag is empty");
  const location = str(input.location);
  if (!(await col("locations").findOne({ _id: location }, opt)))
    fail("Unknown location");
  if (!["pickup", "delivery"].includes(input.mode)) fail("Choose fulfillment");
  const address = input.mode === "delivery" ? str(input.address, 500) : "";
  const account = await col("users").findOne({ _id: owner }, opt);
  const member = account?.expires > new Date().toISOString();
  const settings = await col("settings").findOne({ _id: "membership" }, opt);
  const rate = member ? settings.discount : 0;
  let subtotal = 0,
    memberSavings = 0,
    pairSavings = 0;
  const items = [];
  for (const l of cart) {
    const p = await col("products").findOne({ _id: l.sku, active: true }, opt);
    if (!p) fail("Variant unavailable");
    const unit = p.price - Math.floor((p.price * rate) / 100);
    items.push({ ...l, name: p.name, price: p.price, unit });
    subtotal += l.qty * p.price;
    memberSavings += l.qty * (p.price - unit);
    pairSavings += Math.floor(l.qty / 2) * Math.floor(unit / 2);
  }
  let after = subtotal - memberSavings,
    discount = 0;
  const coupon = (input.coupon || "").trim().toUpperCase();
  if (coupon) {
    const day = new Date().toISOString().slice(0, 10);
    const p = await col("promos").findOne(
      { _id: coupon, active: true, start: { $lte: day }, end: { $gte: day } },
      opt,
    );
    if (!p || after < p.min) fail("Coupon inactive or minimum unmet");
    discount = Math.min(
      after,
      p.type === "pair"
        ? pairSavings
        : p.type === "percent"
          ? Math.floor((after * p.value) / 100)
          : p.value,
    );
  }
  const redeem = num(input.redeem || 0);
  if (redeem > Math.max(0, account?.points || 0) || redeem > after - discount)
    fail("Points exceed available balance or merchandise total");
  const net = after - discount - redeem,
    tax = Math.round(net * 0.06),
    fee = input.mode === "delivery" && net < 6000 ? 595 : 0;
  return {
    lines: items,
    location,
    mode: input.mode,
    address,
    coupon,
    subtotal,
    memberSavings,
    discount,
    redeem,
    net,
    tax,
    fee,
    total: net + tax + fee,
    earn: account ? Math.floor(net / 100) : 0,
  };
}
