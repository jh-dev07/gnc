"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Browse = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const api_1 = require("../shared/api");
function Browse({ data, loc, add, user, act, view, go }) {
    const [q, search] = (0, react_1.useState)(""), [sort, order] = (0, react_1.useState)("featured"), [available, stockOnly] = (0, react_1.useState)(false);
    const [detail, show] = (0, react_1.useState)("");
    let products = data.products;
    const qty = (sku) => data.stock.find((s) => s.sku === sku && s.location === loc)?.qty || 0;
    let item = products.find((p) => p._id === detail);
    const best = new Map(data.best.map((b) => [b._id, b.units]));
    let shown = products
        .filter((p) => (view === "Shop" ||
        (view === "Deals" && p.deal) ||
        (view === "Best sellers" && best.has(p._id)) ||
        p.category === view) &&
        [p.name, p.category, p.size]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase()) &&
        (!available || qty(p._id) > 0))
        .sort((a, b) => sort === "price"
        ? a.price - b.price
        : sort === "high"
            ? b.price - a.price
            : view === "Best sellers"
                ? Number(best.get(b._id)) - Number(best.get(a._id))
                : a._id.localeCompare(b._id));
    if (item)
        return ((0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("button", { className: "link", onClick: () => show(""), children: "\u2190 Back to collection" }), (0, jsx_runtime_1.jsxs)("div", { className: "detail", children: [(0, jsx_runtime_1.jsx)("img", { src: item.image }), (0, jsx_runtime_1.jsxs)("article", { children: [(0, jsx_runtime_1.jsx)("small", { children: item.category }), (0, jsx_runtime_1.jsx)("h1", { children: item.family }), (0, jsx_runtime_1.jsx)("p", { children: item.description }), (0, jsx_runtime_1.jsxs)("label", { children: ["Variant", (0, jsx_runtime_1.jsx)("select", { value: detail, onChange: (e) => show(e.target.value), children: products
                                                .filter((p) => p.family === item.family)
                                                .map((p) => ((0, jsx_runtime_1.jsxs)("option", { value: p._id, children: [p.variant, " \u00B7 ", p.size] }, p._id))) })] }), (0, jsx_runtime_1.jsx)("h2", { children: (0, api_1.money)(item.price) }), (0, jsx_runtime_1.jsxs)("p", { children: [qty(detail), " available at your store"] }), (0, jsx_runtime_1.jsx)("button", { disabled: !qty(detail), onClick: () => add(detail), children: "Add to bag" }), user && ((0, jsx_runtime_1.jsx)("button", { className: "link", onClick: () => act(() => (0, api_1.api)("/wishlist", { sku: detail })), children: user.wishlist.includes(detail)
                                        ? "Remove from wishlist"
                                        : "Save to wishlist" })), (0, jsx_runtime_1.jsx)("h3", { children: "Location availability" }), data.locations.map((l) => ((0, jsx_runtime_1.jsxs)("p", { children: [l.name, " \u00B7", " ", data.stock.find((s) => s.location === l._id && s.sku === detail)?.qty || 0] }, l._id)))] })] }), (0, jsx_runtime_1.jsx)("h2", { children: "Verified reviews" }), data.reviews
                    .filter((r) => r.sku === detail)
                    .map((r) => ((0, jsx_runtime_1.jsxs)("p", { children: [r.rating, "/5 \u00B7 ", r.text] }, r._id))), !data.reviews.some((r) => r.sku === detail) && (0, jsx_runtime_1.jsx)("p", { children: "No reviews yet." })] }));
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [view === "Shop" && ((0, jsx_runtime_1.jsx)("div", { className: "hero", children: (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("small", { children: "SUMMIT PROVISIONS" }), (0, jsx_runtime_1.jsxs)("h1", { children: ["Fuel for the", (0, jsx_runtime_1.jsx)("br", {}), "long way."] }), (0, jsx_runtime_1.jsx)("p", { children: "Shop training staples, daily essentials and trail food." }), (0, jsx_runtime_1.jsx)("button", { onClick: () => go("Deals"), children: "Explore deals \u2192" })] }) })), (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("small", { children: "THE FIELD COLLECTION" }), (0, jsx_runtime_1.jsx)("h2", { children: view === "Shop" ? "Explore the shelves" : view }), view === "Deals" && ((0, jsx_runtime_1.jsx)("p", { children: data.promos
                            .map((p) => p._id +
                            " · " +
                            (p.type === "percent"
                                ? p.value + "% off"
                                : p.type === "fixed"
                                    ? (0, api_1.money)(p.value) + " off"
                                    : "second matching unit half off"))
                            .join("   /   ") })), (0, jsx_runtime_1.jsxs)("div", { className: "tools", children: [(0, jsx_runtime_1.jsx)("input", { "aria-label": "Search", placeholder: "Search the collection\u2026", value: q, onChange: (e) => search(e.target.value) }), (0, jsx_runtime_1.jsxs)("select", { "aria-label": "Sort", value: sort, onChange: (e) => order(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "featured", children: "Featured" }), (0, jsx_runtime_1.jsx)("option", { value: "price", children: "Price \u00B7 low to high" }), (0, jsx_runtime_1.jsx)("option", { value: "high", children: "Price \u00B7 high to low" })] }), (0, jsx_runtime_1.jsxs)("label", { children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: available, onChange: (e) => stockOnly(e.target.checked) }), " ", "In stock here"] })] }), (0, jsx_runtime_1.jsx)("div", { className: "grid", children: shown.map((p) => ((0, jsx_runtime_1.jsxs)("article", { className: "card", children: [(0, jsx_runtime_1.jsx)("button", { className: "picture", onClick: () => show(p._id), children: (0, jsx_runtime_1.jsx)("img", { alt: p.family, src: p.image }) }), (0, jsx_runtime_1.jsxs)("small", { children: [p.category, " / ", p.size] }), (0, jsx_runtime_1.jsx)("button", { className: "title", onClick: () => show(p._id), children: p.name }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("b", { children: (0, api_1.money)(p.price) }), (0, jsx_runtime_1.jsx)("button", { disabled: !qty(p._id), onClick: () => add(p._id), children: qty(p._id) ? "Add +" : "Sold out" })] })] }, p._id))) }), !shown.length && ((0, jsx_runtime_1.jsx)("p", { children: view === "Best sellers"
                            ? "Rankings appear after the first fulfilled order."
                            : "No matching products." }))] })] }));
}
exports.Browse = Browse;
