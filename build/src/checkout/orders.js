"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.place = exports.fingerprint = void 0;
const core_1 = require("../core");
const quote_1 = require("../pricing/quote");
const move_1 = require("../inventory/move");
const ledger_1 = require("../loyalty/ledger");
const crypto_1 = require("crypto");
const fingerprint = (v) => (0, crypto_1.createHash)("sha256").update(JSON.stringify(v)).digest("hex");
exports.fingerprint = fingerprint;
async function place(s, owner, key, input, expected) {
    const opts = { session: s };
    const old = await (0, core_1.col)("orders").findOne({ owner, key }, opts);
    if (old)
        return old;
    const quote = await (0, quote_1.price)(owner, input, s);
    if (expected !== undefined && expected !== (0, exports.fingerprint)(quote))
        (0, core_1.fail)("Quote changed. Review the new total.", 409);
    const _id = (0, core_1.id)();
    for (const l of quote.lines)
        await (0, move_1.move)(s, quote.location, l.sku, -l.qty, "checkout", _id);
    await (0, ledger_1.points)(s, owner, -quote.redeem, "redeemed", _id);
    const order = {
        _id,
        owner,
        key,
        quote,
        at: (0, core_1.now)(),
        status: "placed",
        payment: "due",
        history: [{ status: "placed", at: (0, core_1.now)() }],
    };
    await (0, core_1.col)("orders").insertOne(order, opts);
    return order;
}
exports.place = place;
(0, core_1.route)("post", "/quote", [], async (r) => {
    const quote = await (0, quote_1.price)(r.owner, r.body);
    return { quote, token: (0, exports.fingerprint)(quote) };
});
(0, core_1.route)("post", "/checkout", [], async (r) => {
    const key = (0, core_1.str)(r.body.key), token = (0, core_1.str)(r.body.token);
    try {
        return await (0, core_1.tx)(async (s) => {
            const existing = await (0, core_1.col)("orders").findOne({ owner: r.owner, key }, { session: s });
            if (existing)
                return existing;
            const order = await place(s, r.owner, key, r.body, token);
            await (0, core_1.col)("carts").updateOne({ _id: r.owner }, { $set: { lines: [] } }, { session: s });
            return order;
        });
    }
    catch (e) {
        if (e.code === 11000) {
            const existing = await (0, core_1.col)("orders").findOne({ owner: r.owner, key });
            if (existing)
                return existing;
        }
        throw e;
    }
});
(0, core_1.route)("get", "/account", [], async (r) => {
    const result = {};
    for (const name of ["orders", "ledger", "tickets", "subscriptions"])
        result[name] = await (0, core_1.col)(name)
            .find({ owner: r.owner })
            .sort({ at: -1 })
            .toArray();
    return result;
});
