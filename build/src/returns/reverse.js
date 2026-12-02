"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.release = void 0;
const move_1 = require("../inventory/move");
const ledger_1 = require("../loyalty/ledger");
async function release(s, order, reason) {
    for (const line of order.quote.lines)
        await (0, move_1.move)(s, order.quote.location, line.sku, line.qty, reason, order._id);
    await (0, ledger_1.points)(s, order.owner, order.quote.redeem, "redemption reversed", order._id);
    if (reason === "approve")
        await (0, ledger_1.points)(s, order.owner, -order.quote.earn, "earned points reversed", order._id);
}
exports.release = release;
