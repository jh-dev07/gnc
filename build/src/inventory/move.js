"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.move = void 0;
const core_1 = require("../core");
async function move(s, location, sku, delta, reason, reference) {
    const opts = { session: s };
    const key = location + "/" + sku;
    if (delta > 0)
        await (0, core_1.col)("stock").updateOne({ _id: key }, { $inc: { qty: delta }, $set: { location, sku } }, { ...opts, upsert: true });
    else if (!(await (0, core_1.col)("stock").updateOne({ _id: key, qty: { $gte: -delta } }, { $inc: { qty: delta } }, opts)).modifiedCount)
        (0, core_1.fail)("Insufficient stock for " + sku, 409);
    await (0, core_1.col)("movements").insertOne({ _id: (0, core_1.id)(), location, sku, delta, reason, reference, at: (0, core_1.now)() }, opts);
}
exports.move = move;
