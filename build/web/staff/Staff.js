"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Staff = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const api_1 = require("../shared/api");
const Auth_1 = require("../shared/Auth");
const Orders_1 = require("./Orders");
const Records_1 = require("./Records");
function Staff() {
    const [user, set] = (0, react_1.useState)(null), [menu, items] = (0, react_1.useState)([]), [section, page] = (0, react_1.useState)(""), [rows, data] = (0, react_1.useState)(null), [message, msg] = (0, react_1.useState)("");
    async function load(k) {
        let v = await (0, api_1.api)("/staff/" + k);
        data(v);
        page(k);
    }
    async function refresh() {
        const m = await (0, api_1.api)("/me");
        set(m.user);
        if (m.user && m.user.role !== "customer") {
            const opts = await (0, api_1.api)("/staff/menu");
            items(opts);
            await load(section || opts[0]);
        }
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
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("header", { children: [(0, jsx_runtime_1.jsxs)("a", { className: "brand", href: "/", children: ["Summit ", (0, jsx_runtime_1.jsx)("i", { children: "Operations" })] }), user && ((0, jsx_runtime_1.jsx)("button", { onClick: () => act(() => (0, api_1.api)("/logout", {})), children: "Sign out" }))] }), (0, jsx_runtime_1.jsxs)("main", { children: [message && (0, jsx_runtime_1.jsx)("p", { role: "status", children: message }), !user ? ((0, jsx_runtime_1.jsx)(Auth_1.Auth, { done: refresh, staff: true })) : user.role === "customer" ? ((0, jsx_runtime_1.jsx)("p", { children: "Staff access required." })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("nav", { children: menu.map((k) => ((0, jsx_runtime_1.jsx)("button", { className: section === k ? "current" : "", onClick: () => load(k).catch((e) => msg(e.message)), children: k }, k))) }), (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("small", { children: "STORE OPERATIONS" }), (0, jsx_runtime_1.jsx)("h1", { children: section }), rows &&
                                        (section === "orders" ? ((0, jsx_runtime_1.jsx)(Orders_1.Orders, { rows: rows, act: act, role: user.role })) : ((0, jsx_runtime_1.jsx)(Records_1.Records, { rows: rows, domain: section, role: user.role, act: act }, section)))] })] }))] })] }));
}
exports.Staff = Staff;
