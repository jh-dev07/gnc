"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Bag = exports.Receipt = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const api_1 = require("../shared/api");
function Receipt({ q }) {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "receipt", children: [q.lines.map((l) => ((0, jsx_runtime_1.jsxs)("p", { children: [l.qty, " \u00D7 ", l.name, " ", (0, jsx_runtime_1.jsx)("b", { children: (0, api_1.money)(l.price * l.qty) })] }, l.sku))), [
                ["Subtotal", q.subtotal],
                ["Member savings", -q.memberSavings],
                ["Coupon", -q.discount],
                ["Points applied", -q.redeem],
                ["Tax", q.tax],
                ["Delivery", q.fee],
                ["Total", q.total],
            ].map(([k, v]) => ((0, jsx_runtime_1.jsxs)("p", { children: [k, (0, jsx_runtime_1.jsx)("b", { children: (0, api_1.money)(Number(v)) })] }, k))), (0, jsx_runtime_1.jsxs)("small", { children: [q.earn, " points on fulfillment"] })] }));
}
exports.Receipt = Receipt;
function Bag({ cart, data, loc, user, act, go }) {
    const [mode, setMode] = (0, react_1.useState)("pickup"), [address, addr] = (0, react_1.useState)(user?.addresses[0] || ""), [coupon, code] = (0, react_1.useState)(""), [redeem, points] = (0, react_1.useState)(0), [days, freq] = (0, react_1.useState)(30), [first, setFirst] = (0, react_1.useState)(""), [offer, set] = (0, react_1.useState)(null), [key, id] = (0, react_1.useState)(api_1.requestKey);
    let input = {
        lines: cart.lines,
        location: loc,
        mode,
        address,
        coupon,
        redeem,
    };
    const sig = JSON.stringify(input);
    const ready = sig === offer?.sig;
    function change(sku, qty) {
        act(() => (0, api_1.api)("/cart", {
            lines: cart.lines
                .map((l) => (l.sku === sku ? { sku, qty } : l))
                .filter((l) => l.qty > 0),
        }));
    }
    return ((0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h1", { children: "Your bag" }), cart.lines.map((l) => ((0, jsx_runtime_1.jsxs)("div", { className: "row line", children: [(0, jsx_runtime_1.jsx)("span", { children: data.products.find((p) => p._id === l.sku)?.name || l.sku }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("button", { "aria-label": "Decrease", onClick: () => change(l.sku, l.qty - 1), children: "\u2212" }), " ", l.qty, " ", (0, jsx_runtime_1.jsx)("button", { "aria-label": "Increase", onClick: () => change(l.sku, l.qty + 1), children: "+" })] })] }, l.sku))), user && ((0, jsx_runtime_1.jsx)("div", { className: "links", children: ["save", "load"].map((a) => ((0, jsx_runtime_1.jsx)("button", { onClick: () => act(() => (0, api_1.api)("/cart/" + a, {})), children: a === "save" ? "Save bag" : "Restore saved bag" }, a))) })), !!cart.lines.length && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("h2", { children: "Checkout" }), (0, jsx_runtime_1.jsxs)("div", { className: "tools", children: [(0, jsx_runtime_1.jsxs)("label", { children: ["Fulfillment", (0, jsx_runtime_1.jsxs)("select", { value: mode, onChange: (e) => setMode(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { children: "pickup" }), (0, jsx_runtime_1.jsx)("option", { children: "delivery" })] })] }), mode === "delivery" && ((0, jsx_runtime_1.jsxs)("label", { children: ["Delivery address", (0, jsx_runtime_1.jsx)("input", { list: "addresses", value: address, onChange: (e) => addr(e.target.value) }), (0, jsx_runtime_1.jsx)("datalist", { id: "addresses", children: user?.addresses.map((a) => (0, jsx_runtime_1.jsx)("option", { value: a }, a)) })] })), (0, jsx_runtime_1.jsxs)("label", { children: ["Coupon", (0, jsx_runtime_1.jsx)("input", { value: coupon, onChange: (e) => code(e.target.value) })] }), user && ((0, jsx_runtime_1.jsxs)("label", { children: ["Redeem points", (0, jsx_runtime_1.jsx)("input", { type: "number", min: "0", value: redeem, onChange: (e) => points(+e.target.value) })] }))] }), (0, jsx_runtime_1.jsx)("button", { onClick: () => act(async () => {
                            const result = await (0, api_1.api)("/quote", input);
                            set({ ...result, sig });
                            id((0, api_1.requestKey)());
                        }), children: "Review order total" }), ready && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(Receipt, { q: offer.quote }), (0, jsx_runtime_1.jsxs)("button", { onClick: () => act(async () => {
                                    await (0, api_1.api)("/checkout", {
                                        ...input,
                                        key,
                                        token: offer.token,
                                    });
                                    go("Account");
                                }), children: ["Confirm \u00B7 pay ", (0, api_1.money)(offer.quote.total), " on ", mode] })] })), user && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("h3", { children: "Recurring order" }), (0, jsx_runtime_1.jsxs)("label", { children: ["Frequency in days", (0, jsx_runtime_1.jsx)("input", { type: "number", min: "7", max: "90", value: days, onChange: (e) => freq(+e.target.value) })] }), (0, jsx_runtime_1.jsxs)("label", { children: ["First order date (optional)", (0, jsx_runtime_1.jsx)("input", { type: "date", value: first, onChange: (e) => setFirst(e.target.value) })] }), (0, jsx_runtime_1.jsx)("button", { onClick: () => act(async () => {
                                    await (0, api_1.api)("/subscriptions", { ...input, days, first });
                                    go("Account");
                                }), children: "Schedule this bag" }), (0, jsx_runtime_1.jsx)("p", { children: "By default the first order runs after one interval at then-current prices. Coupons and points are excluded." })] }))] })), !cart.lines.length && (0, jsx_runtime_1.jsx)("p", { children: "Your bag is empty." })] }));
}
exports.Bag = Bag;
