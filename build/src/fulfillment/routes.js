"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("../core");
const reverse_1 = require("../returns/reverse");
const manual_1 = require("../payments/manual");
const ledger_1 = require("../loyalty/ledger");
(0, core_1.route)("post", "/orders/:id/action", [], async (r) => (0, core_1.tx)(async (s) => {
    const opt = { session: s }, o = await (0, core_1.col)("orders").findOne({ _id: r.params.id }, opt);
    if (!o)
        (0, core_1.fail)("Unknown order", 404);
    const a = (0, core_1.str)(r.body.action);
    const staff = ["admin", "fulfillment"].includes(r.user?.role);
    if (!(staff || (o.owner === r.owner && ["cancel", "request"].includes(a))))
        (0, core_1.fail)("Permission denied", 403);
    const allowed = {
        placed: ["cancel", "prepare"],
        preparing: ["dispatch"],
        ready: ["complete"],
        shipped: ["complete"],
        complete: ["request"],
        requested: ["approve", "reject"],
        approved: ["refund"],
    };
    if (!allowed[o.status]?.includes(a))
        (0, core_1.fail)("Action unavailable", 409);
    const status = {
        cancel: "cancelled",
        prepare: "preparing",
        dispatch: o.quote.mode === "pickup" ? "ready" : "shipped",
        complete: "complete",
        request: "requested",
        approve: "approved",
        reject: "complete",
        refund: "refunded",
    }[a];
    let payment = o.payment, tracking = o.tracking || "", note = "";
    if (a === "dispatch" && o.quote.mode === "delivery")
        tracking = (0, core_1.str)(r.body.tracking);
    if (["request", "reject", "refund"].includes(a))
        note = (0, core_1.str)(r.body.note, 500);
    if (a === "cancel" || a === "approve")
        await (0, reverse_1.release)(s, o, a);
    if (a === "cancel")
        payment = "void";
    if (a === "complete") {
        payment = "manual payment recorded";
        await (0, manual_1.recordManual)(s, o, r.owner, "collection", "Pay on " + o.quote.mode);
        await (0, ledger_1.points)(s, o.owner, o.quote.earn, "earned", o._id);
    }
    if (a === "approve") {
        payment = "manual refund due";
    }
    if (a === "refund") {
        payment = "manual refund recorded";
        await (0, manual_1.recordManual)(s, o, r.owner, "refund", note);
    }
    await (0, core_1.col)("orders").updateOne({ _id: o._id }, {
        $set: { status, payment, tracking },
        $push: { history: { status, at: (0, core_1.now)(), note, actor: r.owner } },
    }, opt);
    if (staff)
        await (0, core_1.audit)(s, r, a, o._id);
    return { status, payment };
}));
