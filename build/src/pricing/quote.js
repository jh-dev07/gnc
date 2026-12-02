"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.price = void 0;
const core_1 = require("../core");
const routes_1 = require("../catalog/routes");
async function price(owner, input, session) {
    const opt = { session }, cart = (0, routes_1.lines)(input.lines);
    if (!cart.length)
        (0, core_1.fail)("Your bag is empty");
    const location = (0, core_1.str)(input.location);
    if (!(await (0, core_1.col)("locations").findOne({ _id: location }, opt)))
        (0, core_1.fail)("Unknown location");
    if (!["pickup", "delivery"].includes(input.mode))
        (0, core_1.fail)("Choose fulfillment");
    const address = input.mode === "delivery" ? (0, core_1.str)(input.address, 500) : "";
    const account = await (0, core_1.col)("users").findOne({ _id: owner }, opt);
    const member = account?.expires > new Date().toISOString();
    const settings = await (0, core_1.col)("settings").findOne({ _id: "membership" }, opt);
    const rate = member ? settings.discount : 0;
    let subtotal = 0, memberSavings = 0, pairSavings = 0;
    const items = [];
    for (const l of cart) {
        const p = await (0, core_1.col)("products").findOne({ _id: l.sku, active: true }, opt);
        if (!p)
            (0, core_1.fail)("Variant unavailable");
        const unit = p.price - Math.floor((p.price * rate) / 100);
        items.push({ ...l, name: p.name, price: p.price, unit });
        subtotal += l.qty * p.price;
        memberSavings += l.qty * (p.price - unit);
        pairSavings += Math.floor(l.qty / 2) * Math.floor(unit / 2);
    }
    let after = subtotal - memberSavings, discount = 0;
    const coupon = (input.coupon || "").trim().toUpperCase();
    if (coupon) {
        const day = new Date().toISOString().slice(0, 10);
        const p = await (0, core_1.col)("promos").findOne({ _id: coupon, active: true, start: { $lte: day }, end: { $gte: day } }, opt);
        if (!p || after < p.min)
            (0, core_1.fail)("Coupon inactive or minimum unmet");
        discount = Math.min(after, p.type === "pair"
            ? pairSavings
            : p.type === "percent"
                ? Math.floor((after * p.value) / 100)
                : p.value);
    }
    const redeem = (0, core_1.num)(input.redeem || 0);
    if (redeem > Math.max(0, account?.points || 0) || redeem > after - discount)
        (0, core_1.fail)("Points exceed available balance or merchandise total");
    const net = after - discount - redeem, tax = Math.round(net * 0.06), fee = input.mode === "delivery" && net < 6000 ? 595 : 0;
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
exports.price = price;
