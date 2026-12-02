"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.points = void 0;
const core_1 = require("../core");
async function points(s, owner, delta, reason, reference) {
    if (!delta)
        return;
    await (0, core_1.col)("users").updateOne({ _id: owner }, { $inc: { points: delta } }, { session: s });
    await (0, core_1.col)("ledger").insertOne({ _id: (0, core_1.id)(), owner, delta, reason, reference, at: (0, core_1.now)() }, { session: s });
}
exports.points = points;
(0, core_1.route)("post", "/membership", core_1.shopper, async (r) => (0, core_1.tx)(async (s) => {
    const o = { session: s };
    const u = await (0, core_1.col)("users").findOne({ _id: r.owner }, o);
    const cfg = await (0, core_1.col)("settings").findOne({ _id: "membership" }, o);
    if (u.expires && Date.parse(u.expires) > Date.now() + 30 * 86400000)
        throw Object.assign(new Error("Renewal opens 30 days before expiry"), {
            status: 400,
        });
    const expires = new Date(Math.max(Date.now(), Date.parse(u.expires) || 0) +
        cfg.duration * 86400000).toISOString();
    await (0, core_1.col)("users").updateOne({ _id: r.owner }, { $set: { expires } }, o);
    return { expires };
}));
