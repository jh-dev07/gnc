"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Shop = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const api_1 = require("../shared/api");
const Browse_1 = require("./Browse");
const Bag_1 = require("./Bag");
const Account_1 = require("./Account");
function Shop() {
    const [state, set] = (0, react_1.useState)(null), [view, go] = (0, react_1.useState)("Shop"), [loc, location] = (0, react_1.useState)("loc0"), [message, msg] = (0, react_1.useState)("");
    async function refresh() {
        const m = await (0, api_1.api)("/me");
        const [data, cart, account] = await Promise.all([
            (0, api_1.api)("/catalog"),
            (0, api_1.api)("/cart"),
            (0, api_1.api)("/account"),
        ]);
        set({ user: m.user, data, cart, account });
    }
    (0, react_1.useEffect)(() => {
        refresh().catch((e) => msg(e.message));
    }, []);
    async function act(fn) {
        try {
            await fn();
            await refresh();
            msg("Saved.");
        }
        catch (e) {
            msg(e.message);
        }
    }
    function add(sku) {
        act(() => {
            const lines = state.cart.lines.slice();
            const i = lines.findIndex((l) => l.sku === sku);
            if (i < 0)
                lines.push({ sku, qty: 1 });
            else
                lines[i] = { sku, qty: lines[i].qty + 1 };
            return (0, api_1.api)("/cart", { lines });
        });
    }
    if (!state)
        return (0, jsx_runtime_1.jsx)("p", { children: message || "Opening Summit Provisions…" });
    const props = { ...state, act, refresh, add, loc, view, go };
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("aside", { children: "FIELD CLUB \u00B7 Member pricing with Summit Plus" }), (0, jsx_runtime_1.jsxs)("header", { children: [(0, jsx_runtime_1.jsxs)("button", { className: "brand", onClick: () => go("Shop"), children: ["Summit ", (0, jsx_runtime_1.jsx)("i", { children: "Provisions" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "tools", children: [(0, jsx_runtime_1.jsx)("select", { "aria-label": "Your store", value: loc, onChange: (e) => location(e.target.value), children: state.data.locations.map((l) => ((0, jsx_runtime_1.jsx)("option", { value: l._id, children: l.name }, l._id))) }), (0, jsx_runtime_1.jsx)("button", { className: "link", onClick: () => go("Account"), children: "Account" }), (0, jsx_runtime_1.jsxs)("button", { onClick: () => go("Bag"), children: ["Bag (", state.cart.lines.reduce((n, l) => n + l.qty, 0), ")"] })] })] }), (0, jsx_runtime_1.jsx)("nav", { children: [
                    "Shop",
                    "Deals",
                    "Best sellers",
                    ...state.data.categories.map((c) => c._id),
                ].map((x) => ((0, jsx_runtime_1.jsx)("button", { className: view === x ? "current" : "", onClick: () => go(x), children: state.data.categories.find((c) => c._id === x)?.name || x }, x))) }), (0, jsx_runtime_1.jsxs)("main", { children: [message && ((0, jsx_runtime_1.jsxs)("div", { role: "status", className: "notice", children: [message, (0, jsx_runtime_1.jsx)("button", { "aria-label": "Dismiss", onClick: () => msg(""), children: "\u00D7" })] })), view === "Account" ? ((0, jsx_runtime_1.jsx)(Account_1.Account, { ...props })) : view === "Bag" ? ((0, jsx_runtime_1.jsx)(Bag_1.Bag, { ...props })) : ((0, jsx_runtime_1.jsx)(Browse_1.Browse, { ...props }, view))] }), (0, jsx_runtime_1.jsxs)("footer", { children: ["Summit Provisions \u00B7 ", (0, jsx_runtime_1.jsx)("a", { href: "/staff", children: "Staff entrance" })] })] }));
}
exports.Shop = Shop;
