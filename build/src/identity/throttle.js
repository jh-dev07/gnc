"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.throttle = void 0;
const core_1 = require("../core");
/** Scope attempts to a source address and a 10-minute window, persisted across restarts. */
async function throttle(r) {
    const bucket = Math.floor(Date.now() / 600000);
    const key = [r.socket.remoteAddress, r.path, bucket].join("/");
    const { value } = await (0, core_1.col)("attempts").findOneAndUpdate({ _id: key }, {
        $inc: { count: 1 },
        $setOnInsert: { expires: new Date((bucket + 2) * 600000) },
    }, { upsert: true, returnDocument: "after" });
    if (value.count > 80)
        (0, core_1.fail)("Too many attempts. Try again in ten minutes.", 429);
}
exports.throttle = throttle;
