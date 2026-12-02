import { col, route, fail, str, num, tx, audit, id, now } from "../core";
import { move } from "../inventory/move";
const roles: any = {
  products: ["catalog"],
  categories: ["catalog"],
  locations: ["catalog", "fulfillment"],
  stock: ["fulfillment"],
  movements: ["fulfillment"],
  promos: ["catalog"],
  orders: ["fulfillment", "support"],
  payments: ["fulfillment"],
  reviews: ["support"],
  tickets: ["support"],
  users: ["support"],
  settings: [],
  audit: [],
  reports: ["fulfillment"],
};
const allowed = (r: any, key: string) =>
  Object.hasOwnProperty.call(roles, key) &&
  (r.user?.role === "admin" || roles[key].includes(r.user?.role));
route("get", "/staff/menu", ["catalog", "support", "fulfillment"], async (r) =>
  Object.keys(roles).filter((k) => allowed(r, k)),
);
route(
  "get",
  "/staff/:domain",
  ["catalog", "support", "fulfillment"],
  async (r) => {
    const k = r.params.domain;
    if (!allowed(r, k)) fail("Permission denied", 403);
    if (k === "reports") {
      const paid = await col("orders")
        .find({
          payment: { $in: ["manual payment recorded", "manual refund due"] },
        })
        .toArray();
      const skus = new Map<string, number>();
      for (const o of paid)
        for (const l of o.quote.lines)
          skus.set(l.name, (skus.get(l.name) || 0) + l.qty);
      return {
        orderCount: await col("orders").countDocuments(),
        collectedCents: paid.reduce((n, o) => n + o.quote.total, 0),
        bestSellers: [...skus].sort((a, b) => b[1] - a[1]),
        lowStock: await col("stock")
          .find({ qty: { $lte: 4 } })
          .toArray(),
      };
    }
    return col(k)
      .find(k === "settings" ? { _id: "membership" } : {}, {
        projection: k === "users" ? { pass: 0, recovery: 0 } : {},
      })
      .toArray();
  },
);
route(
  "post",
  "/staff/:domain",
  ["catalog", "support", "fulfillment"],
  async (r) =>
    tx(async (s) => {
      const k = r.params.domain,
        b = r.body,
        key = str(b._id),
        opt = { session: s };
      if (!allowed(r, k)) fail("Permission denied", 403);
      let fields: any;
      switch (k) {
        case "products": {
          let image = str(b.image, 3000000);
          if (
            !/^\/images\/(?:[0-6]|SP-\d{4})\.png$/.test(image) &&
            !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(image)
          )
            fail("Select a supported photo");
          if (!(await col("categories").findOne({ _id: str(b.category) }, opt)))
            fail("Unknown category");
          fields = {
            name: str(b.name),
            category: b.category,
            family: str(b.family),
            variant: str(b.variant),
            size: str(b.size),
            description: str(b.description, 2000),
            image,
            price: num(b.price, 1),
            active: b.active === true,
            deal: b.deal === true,
          };
          break;
        }
        case "categories":
        case "locations":
          fields = { name: str(b.name) };
          break;
        case "stock": {
          if (
            !(await col("locations").findOne({ _id: str(b.location) }, opt)) ||
            !(await col("products").findOne({ _id: str(b.sku) }, opt))
          )
            fail("Unknown location or variant");
          const d = num(b.delta, -100000, 100000);
          if (!d) fail("Nonzero adjustment required");
          await move(s, b.location, b.sku, d, str(b.reason), r.user._id);
          break;
        }
        case "promos": {
          if (
            !["percent", "fixed", "pair"].includes(b.type) ||
            !/^\d{4}-\d{2}-\d{2}$/.test(b.start) ||
            !/^\d{4}-\d{2}-\d{2}$/.test(b.end) ||
            b.end < b.start ||
            key !== key.toUpperCase()
          )
            fail("Check promotion dates, code and method");
          fields = {
            type: b.type,
            value:
              b.type === "pair"
                ? 50
                : num(b.value, 1, b.type === "percent" ? 100 : 100000),
            min: num(b.min),
            start: b.start,
            end: b.end,
            active: b.active === true,
          };
          break;
        }
        case "settings":
          if (key !== "membership") fail("Unknown settings");
          fields = {
            discount: num(b.discount, 0, 50),
            duration: num(b.duration, 31, 730),
          };
          break;
        case "users":
          if (
            r.user.role !== "admin" ||
            key === r.owner ||
            ![
              "customer",
              "catalog",
              "fulfillment",
              "support",
              "admin",
            ].includes(b.role)
          )
            fail("Role change denied", 403);
          if (!(await col(k).findOne({ _id: key }, opt))) fail("Unknown user");
          fields = { role: b.role };
          break;
        case "reviews":
        case "tickets":
          if (!(await col(k).findOne({ _id: key }, opt)))
            fail("Unknown record");
          fields =
            k === "reviews"
              ? { visible: b.visible === true }
              : { reply: str(b.reply, 2000), status: "answered" };
          break;
        default:
          fail("Read only");
      }
      if (fields)
        await col(k).updateOne(
          { _id: key },
          { $set: fields },
          { ...opt, upsert: true },
        );
      await audit(s, r, "update " + k, key);
    }),
);
