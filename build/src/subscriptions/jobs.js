"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renew = void 0;
const core_1 = require("../core");
const quote_1 = require("../pricing/quote");
const orders_1 = require("../checkout/orders");
const DAY = 86400000;
(0, core_1.route)("post", "/subscriptions", core_1.shopper, async (r) => {
    const days = (0, core_1.num)(r.body.days, 7, 90), input = { ...r.body, redeem: 0, coupon: "" };
    const first = r.body.first
        ? Date.parse((0, core_1.str)(r.body.first) + "T12:00:00Z")
        : Date.now() + days * DAY;
    if (!Number.isFinite(first) || first <= Date.now())
        (0, core_1.fail)("Choose a future first shipment date");
    await (0, quote_1.price)(r.owner, input);
    await (0, core_1.col)("subscriptions").insertOne({
        _id: (0, core_1.id)(),
        owner: r.owner,
        input,
        days,
        next: new Date(first).toISOString(),
        state: "active",
        at: (0, core_1.now)(),
    });
});
(0, core_1.route)("post", "/subscriptions/:id", core_1.shopper, async (r) => (0, core_1.tx)(async (s) => {
    const opt = { session: s }, q = { _id: r.params.id, owner: r.owner }, sub = await (0, core_1.col)("subscriptions").findOne(q, opt);
    if (!sub || sub.state === "cancelled")
        (0, core_1.fail)("Subscription unavailable");
    const a = (0, core_1.str)(r.body.action);
    const update = { retry: "", error: "" };
    if (a === "skip" && sub.state === "active")
        update.next = new Date(Math.max(Date.now(), Date.parse(sub.next)) + sub.days * DAY).toISOString();
    else if (a === "pause" && sub.state === "active")
        update.state = "paused";
    else if (a === "resume" && sub.state === "paused") {
        update.state = "active";
        update.next = new Date(Date.now() + sub.days * DAY).toISOString();
    }
    else if (a === "cancel")
        update.state = "cancelled";
    else
        (0, core_1.fail)("Action unavailable");
    await (0, core_1.col)("subscriptions").updateOne(q, { $set: update }, opt);
}));
async function renew() {
    const time = (0, core_1.now)(), due = await (0, core_1.col)("subscriptions")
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
            await (0, core_1.tx)(async (s) => {
                const current = await (0, core_1.col)("subscriptions").findOne(q, { session: s });
                if (!current)
                    return;
                await (0, orders_1.place)(s, sub.owner, "renew/" + sub._id + "/" + sub.next, sub.input);
                await (0, core_1.col)("subscriptions").updateOne(q, {
                    $set: {
                        next: new Date(Date.now() + sub.days * DAY).toISOString(),
                        error: "",
                        retry: "",
                    },
                }, { session: s });
            });
        }
        catch (e) {
            await (0, core_1.col)("subscriptions").updateOne(q, {
                $set: {
                    error: e.message,
                    retry: new Date(Date.now() + 3600000).toISOString(),
                },
            });
        }
    }
}
exports.renew = renew;
