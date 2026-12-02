"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordManual = void 0;
const core_1 = require("../core");
/** Till entries record money handled by staff outside the application. */
async function recordManual(s, order, actor, type, reference) {
    await (0, core_1.col)("payments").insertOne({
        _id: (0, core_1.id)(),
        order: order._id,
        location: order.quote.location,
        method: "manual",
        type,
        amount: order.quote.total,
        actor,
        reference,
        at: (0, core_1.now)(),
    }, { session: s });
}
exports.recordManual = recordManual;
