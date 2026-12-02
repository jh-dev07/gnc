"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lines = void 0;
const core_1 = require("../core");
(0, core_1.route)("get", "/catalog", [], async () => {
    const [products, locations, stock, categories, reviews, promos, best] = await Promise.all([
        (0, core_1.col)("products").find({ active: true }).toArray(),
        (0, core_1.col)("locations").find().toArray(),
        (0, core_1.col)("stock").find().toArray(),
        (0, core_1.col)("categories").find().toArray(),
        (0, core_1.col)("reviews").find({ visible: true }).toArray(),
        (0, core_1.col)("promos").find({ active: true }).toArray(),
        (0, core_1.col)("orders")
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
    const membership = await (0, core_1.col)("settings").findOne({ _id: "membership" });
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
(0, core_1.route)("get", "/cart", [], async (r) => (await (0, core_1.col)("carts").findOne({ _id: r.owner })) || { lines: [] });
function lines(v) {
    if (!Array.isArray(v) || v.length > 100)
        (0, core_1.fail)("Invalid cart");
    const seen = new Set();
    return v.map((x) => {
        const sku = (0, core_1.str)(x.sku);
        if (seen.has(sku))
            (0, core_1.fail)("Duplicate variant");
        seen.add(sku);
        return { sku, qty: (0, core_1.num)(x.qty, 1, 99) };
    });
}
exports.lines = lines;
(0, core_1.route)("post", "/cart", [], async (r) => {
    await (0, core_1.col)("carts").updateOne({ _id: r.owner }, { $set: { lines: lines(r.body.lines) } }, { upsert: true });
});
(0, core_1.route)("post", "/cart/save", core_1.shopper, async (r) => {
    const c = await (0, core_1.col)("carts").findOne({ _id: r.owner });
    await (0, core_1.col)("carts").updateOne({ _id: r.owner }, { $set: { saved: c?.lines || [] } }, { upsert: true });
});
(0, core_1.route)("post", "/cart/load", core_1.shopper, async (r) => {
    const c = await (0, core_1.col)("carts").findOne({ _id: r.owner });
    if (!c?.saved)
        (0, core_1.fail)("No saved cart");
    await (0, core_1.col)("carts").updateOne({ _id: r.owner }, { $set: { lines: c.saved } });
});
(0, core_1.route)("post", "/reviews", core_1.shopper, async (r) => {
    const sku = (0, core_1.str)(r.body.sku);
    if (!(await (0, core_1.col)("orders").findOne({
        owner: r.owner,
        status: "complete",
        "quote.lines.sku": sku,
    })))
        (0, core_1.fail)("A fulfilled purchase is required");
    await (0, core_1.col)("reviews").updateOne({ _id: r.owner + "/" + sku }, {
        $set: {
            sku,
            rating: (0, core_1.num)(r.body.rating, 1, 5),
            text: (0, core_1.str)(r.body.text, 1000),
            visible: true,
        },
    }, { upsert: true });
});
(0, core_1.route)("post", "/tickets", core_1.shopper, async (r) => {
    await (0, core_1.col)("tickets").insertOne({
        _id: (0, core_1.id)(),
        owner: r.owner,
        text: (0, core_1.str)(r.body.text, 2000),
        status: "open",
        at: (0, core_1.now)(),
    });
});
