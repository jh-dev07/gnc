"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestKey = exports.form = exports.money = exports.api = void 0;
async function api(path, body) {
    const r = await fetch("/api" + path, body === undefined
        ? {}
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
    const data = await r.json();
    if (!r.ok)
        throw Error(data.error || "Request failed");
    return data;
}
exports.api = api;
const money = (c) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(c / 100);
exports.money = money;
function form(e) {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
}
exports.form = form;
function requestKey() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
exports.requestKey = requestKey;
