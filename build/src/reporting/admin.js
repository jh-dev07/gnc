"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("../core");
const move_1 = require("../inventory/move");
const roles = {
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
const allowed = (r, key) => Object.hasOwnProperty.call(roles, key) &&
    (r.user?.role === "admin" || roles[key].includes(r.user?.role));
(0, core_1.route)("get", "/staff/menu", ["catalog", "support", "fulfillment"], async (r) => Object.keys(roles).filter((k) => allowed(r, k)));
(0, core_1.route)("get", "/staff/:domain", ["catalog", "support", "fulfillment"], async (r) => {
    const k = r.params.domain;
    if (!allowed(r, k))
        (0, core_1.fail)("Permission denied", 403);
    if (k === "reports") {
        const paid = await (0, core_1.col)("orders")
            .find({
            payment: { $in: ["manual payment recorded", "manual refund due"] },
        })
            .toArray();
        const skus = new Map();
        for (const o of paid)
            for (const l of o.quote.lines)
                skus.set(l.name, (skus.get(l.name) || 0) + l.qty);
        return {
            orderCount: await (0, core_1.col)("orders").countDocuments(),
            collectedCents: paid.reduce((n, o) => n + o.quote.total, 0),
            bestSellers: [...skus].sort((a, b) => b[1] - a[1]),
            lowStock: await (0, core_1.col)("stock")
                .find({ qty: { $lte: 4 } })
                .toArray(),
        };
    }
    return (0, core_1.col)(k)
        .find(k === "settings" ? { _id: "membership" } : {}, {
        projection: k === "users" ? { pass: 0, recovery: 0 } : {},
    })
        .toArray();
});
(0, core_1.route)("post", "/staff/:domain", ["catalog", "support", "fulfillment"], async (r) => (0, core_1.tx)(async (s) => {
    const k = r.params.domain, b = r.body, key = (0, core_1.str)(b._id), opt = { session: s };
    if (!allowed(r, k))
        (0, core_1.fail)("Permission denied", 403);
    let fields;
    switch (k) {
        case "products": {
            let image = (0, core_1.str)(b.image, 3000000);
            if (!/^\/images\/(?:[0-6]|SP-\d{4})\.png$/.test(image) &&
                !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(image))
                (0, core_1.fail)("Select a supported photo");
            if (!(await (0, core_1.col)("categories").findOne({ _id: (0, core_1.str)(b.category) }, opt)))
                (0, core_1.fail)("Unknown category");
            fields = {
                name: (0, core_1.str)(b.name),
                category: b.category,
                family: (0, core_1.str)(b.family),
                variant: (0, core_1.str)(b.variant),
                size: (0, core_1.str)(b.size),
                description: (0, core_1.str)(b.description, 2000),
                image,
                price: (0, core_1.num)(b.price, 1),
                active: b.active === true,
                deal: b.deal === true,
            };
            break;
        }
        case "categories":
        case "locations":
            fields = { name: (0, core_1.str)(b.name) };
            break;
        case "stock": {
            if (!(await (0, core_1.col)("locations").findOne({ _id: (0, core_1.str)(b.location) }, opt)) ||
                !(await (0, core_1.col)("products").findOne({ _id: (0, core_1.str)(b.sku) }, opt)))
                (0, core_1.fail)("Unknown location or variant");
            const d = (0, core_1.num)(b.delta, -100000, 100000);
            if (!d)
                (0, core_1.fail)("Nonzero adjustment required");
            await (0, move_1.move)(s, b.location, b.sku, d, (0, core_1.str)(b.reason), r.user._id);
            break;
        }
        case "promos": {
            if (!["percent", "fixed", "pair"].includes(b.type) ||
                !/^\d{4}-\d{2}-\d{2}$/.test(b.start) ||
                !/^\d{4}-\d{2}-\d{2}$/.test(b.end) ||
                b.end < b.start ||
                key !== key.toUpperCase())
                (0, core_1.fail)("Check promotion dates, code and method");
            fields = {
                type: b.type,
                value: b.type === "pair"
                    ? 50
                    : (0, core_1.num)(b.value, 1, b.type === "percent" ? 100 : 100000),
                min: (0, core_1.num)(b.min),
                start: b.start,
                end: b.end,
                active: b.active === true,
            };
            break;
        }
        case "settings":
            if (key !== "membership")
                (0, core_1.fail)("Unknown settings");
            fields = {
                discount: (0, core_1.num)(b.discount, 0, 50),
                duration: (0, core_1.num)(b.duration, 31, 730),
            };
            break;
        case "users":
            if (r.user.role !== "admin" ||
                key === r.owner ||
                ![
                    "customer",
                    "catalog",
                    "fulfillment",
                    "support",
                    "admin",
                ].includes(b.role))
                (0, core_1.fail)("Role change denied", 403);
            if (!(await (0, core_1.col)(k).findOne({ _id: key }, opt)))
                (0, core_1.fail)("Unknown user");
            fields = { role: b.role };
            break;
        case "reviews":
        case "tickets":
            if (!(await (0, core_1.col)(k).findOne({ _id: key }, opt)))
                (0, core_1.fail)("Unknown record");
            fields =
                k === "reviews"
                    ? { visible: b.visible === true }
                    : { reply: (0, core_1.str)(b.reply, 2000), status: "answered" };
            break;
        default:
            (0, core_1.fail)("Read only");
    }
    if (fields)
        await (0, core_1.col)(k).updateOne({ _id: key }, { $set: fields }, { ...opt, upsert: true });
    await (0, core_1.audit)(s, r, "update " + k, key);
}));
