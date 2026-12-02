"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Records = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const api_1 = require("../shared/api");
const defaults = {
    products: {
        _id: "",
        name: "",
        category: "Protein",
        family: "",
        variant: "",
        size: "",
        description: "",
        price: 1999,
        image: "/images/0.png",
        active: true,
        deal: false,
    },
    categories: { _id: "", name: "" },
    locations: { _id: "", name: "" },
    stock: { _id: "adjust", location: "loc0", sku: "", delta: 1, reason: "" },
    promos: {
        _id: "",
        type: "percent",
        value: 10,
        min: 0,
        start: "2026-01-01",
        end: "2099-12-31",
        active: true,
    },
    settings: { _id: "membership", discount: 8, duration: 365 },
    users: { _id: "", role: "customer" },
    reviews: { _id: "", visible: true },
    tickets: { _id: "", reply: "" },
};
function Records({ domain, rows, act, role }) {
    const [edit, set] = (0, react_1.useState)(null), [photo, pic] = (0, react_1.useState)(""), [query, search] = (0, react_1.useState)("");
    const isEditable = defaults[domain] && (domain !== "users" || role === "admin");
    function open(r) {
        pic("");
        set(Object.fromEntries(Object.entries(defaults[domain]).map(([k, v]) => [k, r?.[k] ?? v])));
    }
    if (domain === "reports")
        return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("h2", { children: [(0, api_1.money)(rows.collectedCents), " collected"] }), (0, jsx_runtime_1.jsxs)("p", { children: [rows.orderCount, " orders"] }), (0, jsx_runtime_1.jsx)("h3", { children: "Best sellers by units" }), rows.bestSellers.map(([name, n]) => ((0, jsx_runtime_1.jsxs)("p", { children: [name, " \u00B7 ", n] }, name))), (0, jsx_runtime_1.jsx)("h3", { children: "Low stock by location" }), rows.lowStock.map((s) => ((0, jsx_runtime_1.jsxs)("p", { children: [s.location, " \u00B7 ", s.sku, " \u00B7 ", s.qty, " left"] }, s._id)))] }));
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "tools", children: [(0, jsx_runtime_1.jsx)("input", { "aria-label": "Filter records", placeholder: "Find a record\u2026", value: query, onChange: (e) => search(e.target.value) }), ["products", "categories", "locations", "promos", "stock"].includes(domain) && ((0, jsx_runtime_1.jsx)("button", { onClick: () => open(null), children: domain === "stock" ? "Receive / adjust stock" : "Create record" }))] }), edit && ((0, jsx_runtime_1.jsxs)("form", { className: "editor", onSubmit: (e) => {
                    const data = (0, api_1.form)(e), out = {};
                    for (const [k, v] of Object.entries(edit))
                        out[k] =
                            typeof v === "number"
                                ? Number(data[k])
                                : typeof v === "boolean"
                                    ? data[k] === "on"
                                    : data[k];
                    if (photo)
                        out.image = photo;
                    act(async () => {
                        await (0, api_1.api)("/staff/" + domain, out);
                        set(null);
                    });
                }, children: [Object.entries(edit).map(([k, v]) => ((0, jsx_runtime_1.jsxs)("label", { children: [k, typeof v === "boolean" ? ((0, jsx_runtime_1.jsx)("input", { type: "checkbox", name: k, defaultChecked: v })) : k === "role" || k === "type" ? ((0, jsx_runtime_1.jsx)("select", { name: k, defaultValue: String(v), children: (k === "role"
                                    ? ["customer", "admin", "catalog", "fulfillment", "support"]
                                    : ["percent", "fixed", "pair"]).map((x) => ((0, jsx_runtime_1.jsx)("option", { children: x }, x))) })) : ((0, jsx_runtime_1.jsx)("input", { name: k, type: typeof v === "number" ? "number" : "text", required: k !== "image", defaultValue: String(v), readOnly: k === "_id" && !!v }))] }, k))), domain === "products" && ((0, jsx_runtime_1.jsxs)("label", { children: ["Replace photo", (0, jsx_runtime_1.jsx)("input", { type: "file", accept: "image/png,image/jpeg,image/webp", onChange: (e) => {
                                    const file = e.target.files[0];
                                    if (file) {
                                        const reader = new FileReader();
                                        reader.onload = () => pic(String(reader.result));
                                        reader.readAsDataURL(file);
                                    }
                                } })] })), (0, jsx_runtime_1.jsx)("button", { children: "Save changes" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => set(null), children: "Close" })] }, edit._id)), rows
                .filter((r) => JSON.stringify({ ...r, image: undefined })
                .toLowerCase()
                .includes(query.toLowerCase()))
                .map((r) => ((0, jsx_runtime_1.jsxs)("details", { children: [(0, jsx_runtime_1.jsxs)("summary", { children: [r.name || r.email || r.text || r._id, " ", domain === "stock" && " · " + r.qty + " units"] }), (0, jsx_runtime_1.jsx)("dl", { children: Object.entries(r)
                            .filter(([k]) => k !== "image")
                            .map(([k, v]) => ((0, jsx_runtime_1.jsxs)(react_1.default.Fragment, { children: [(0, jsx_runtime_1.jsx)("dt", { children: k }), (0, jsx_runtime_1.jsx)("dd", { children: typeof v === "object" ? JSON.stringify(v) : String(v) })] }, k))) }), isEditable && ((0, jsx_runtime_1.jsx)("button", { onClick: () => open(r), children: domain === "stock" ? "Adjust stock" : "Edit" }))] }, r._id)))] }));
}
exports.Records = Records;
