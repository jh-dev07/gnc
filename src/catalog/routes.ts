import {
  col,
  fail,
  id,
  now,
  route,
  shopper,
  str,
  tx,
  audit,
  num,
} from "../core";
route("get", "/catalog", [], async () => {
  const [products, locations, stock, categories, reviews, promos, best] =
    await Promise.all([
      col("products").find({ active: true }).toArray(),
      col("locations").find().toArray(),
      col("stock").find().toArray(),
      col("categories").find().toArray(),
      col("reviews").find({ visible: true }).toArray(),
      col("promos").find({ active: true }).toArray(),
      col("orders")
        .aggregate([
          { $match: { status: "complete" } },
          { $unwind: "$quote.lines" },
          {
            $group: {
              _id: "$quote.lines.sku",
              units: { $sum: "$quote.lines.qty" },
            },
          },
          { $sort: { units: -1 } },
        ])
        .toArray(),
    ]);
  const membership = await col("settings").findOne({ _id: "membership" });
  return {
    membership,
    products,
    locations,
    stock,
    categories,
    reviews,
    promos,
    best,
  };
});
route(
  "get",
  "/cart",
  [],
  async (r) => (await col("carts").findOne({ _id: r.owner })) || { lines: [] },
);
export function lines(v: any) {
  if (!Array.isArray(v) || v.length > 100) fail("Invalid cart");
  const seen = new Set();
  return v.map((x) => {
    const sku = str(x.sku);
    if (seen.has(sku)) fail("Duplicate variant");
    seen.add(sku);
    return { sku, qty: num(x.qty, 1, 99) };
  });
}
route("post", "/cart", [], async (r) => {
  await col("carts").updateOne(
    { _id: r.owner },
    { $set: { lines: lines(r.body.lines) } },
    { upsert: true },
  );
});
route("post", "/cart/save", shopper, async (r) => {
  const c = await col("carts").findOne({ _id: r.owner });
  await col("carts").updateOne(
    { _id: r.owner },
    { $set: { saved: c?.lines || [] } },
    { upsert: true },
  );
});
route("post", "/cart/load", shopper, async (r) => {
  const c = await col("carts").findOne({ _id: r.owner });
  if (!c?.saved) fail("No saved cart");
  await col("carts").updateOne({ _id: r.owner }, { $set: { lines: c.saved } });
});
route("post", "/reviews", shopper, async (r) => {
  const sku = str(r.body.sku);
  if (
    !(await col("orders").findOne({
      owner: r.owner,
      status: "complete",
      "quote.lines.sku": sku,
    }))
  )
    fail("A fulfilled purchase is required");
  await col("reviews").updateOne(
    { _id: r.owner + "/" + sku },
    {
      $set: {
        sku,
        rating: num(r.body.rating, 1, 5),
        text: str(r.body.text, 1000),
        visible: true,
      },
    },
    { upsert: true },
  );
});
route("post", "/tickets", shopper, async (r) => {
  await col("tickets").insertOne({
    _id: id(),
    owner: r.owner,
    text: str(r.body.text, 2000),
    status: "open",
    at: now(),
  });
});
