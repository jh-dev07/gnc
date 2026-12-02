"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Orders = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const api_1 = require("../shared/api");
const Bag_1 = require("../shop/Bag");
function Orders({ rows, act, role }) {
    return ((0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: rows
            .slice()
            .reverse()
            .map((o) => ((0, jsx_runtime_1.jsxs)("details", { children: [(0, jsx_runtime_1.jsxs)("summary", { children: [o.status, " \u00B7 ", (0, api_1.money)(o.quote.total), " \u00B7 ", o.quote.mode, " \u00B7 ", o._id] }), (0, jsx_runtime_1.jsx)(Bag_1.Receipt, { q: o.quote }), (0, jsx_runtime_1.jsxs)("p", { children: [o.payment, " \u00B7 ", o.quote.location, " ", o.quote.address, " ", o.tracking] }), o.history.map((h, i) => ((0, jsx_runtime_1.jsxs)("p", { children: [h.at, " \u00B7 ", h.status, " ", h.note] }, i))), role !== "support" &&
                    ({
                        placed: ["prepare", "cancel"],
                        preparing: ["dispatch"],
                        ready: ["complete"],
                        shipped: ["complete"],
                        requested: ["approve", "reject"],
                        approved: ["refund"],
                    }[o.status] || []).map((a) => ((0, jsx_runtime_1.jsxs)("form", { onSubmit: (e) => {
                            const b = (0, api_1.form)(e);
                            act(() => (0, api_1.api)("/orders/" + o._id + "/action", { ...b, action: a }));
                        }, children: [a === "dispatch" && o.quote.mode === "delivery" && ((0, jsx_runtime_1.jsxs)("label", { children: ["Carrier / tracking reference", (0, jsx_runtime_1.jsx)("input", { required: true, name: "tracking" })] })), ["refund", "reject"].includes(a) && ((0, jsx_runtime_1.jsxs)("label", { children: [a === "refund" ? "Manual refund reference" : "Reason", (0, jsx_runtime_1.jsx)("input", { required: true, name: "note" })] })), (0, jsx_runtime_1.jsx)("button", { children: {
                                    complete: "Record payment and complete",
                                    approve: "Accept returned goods and restock",
                                    refund: "Record full manual refund",
                                    dispatch: o.quote.mode === "pickup"
                                        ? "Mark ready for pickup"
                                        : "Mark shipped",
                                }[a] || a })] }, a)))] }, o._id))) }));
}
exports.Orders = Orders;
