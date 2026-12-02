"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.audit = exports.shopper = exports.route = exports.api = exports.tx = exports.num = exports.str = exports.fail = exports.now = exports.id = exports.col = exports.db = exports.client = void 0;
const mongodb_1 = require("mongodb");
const crypto_1 = __importDefault(require("crypto"));
const express_1 = __importDefault(require("express"));
exports.client = new mongodb_1.MongoClient(process.env.MONGO_URI || "mongodb://127.0.0.1:27419/?replicaSet=summit");
exports.db = exports.client.db(process.env.STORE_DB || "summit");
const col = (name) => exports.db.collection(name);
exports.col = col;
const id = () => crypto_1.default.randomUUID();
exports.id = id;
const now = () => new Date().toISOString();
exports.now = now;
function fail(message, status = 400) {
    throw Object.assign(new Error(message), { status });
}
exports.fail = fail;
function str(x, max = 180) {
    if (typeof x !== "string" || !x.trim() || x.length > max)
        fail("Invalid text");
    return x.trim();
}
exports.str = str;
function num(x, min = 0, max = 10000000) {
    if (!Number.isSafeInteger(x) || x < min || x > max)
        fail("Invalid number");
    return x;
}
exports.num = num;
async function tx(fn) {
    const s = exports.client.startSession();
    try {
        let out;
        await s.withTransaction(async () => {
            out = await fn(s);
        });
        return out;
    }
    finally {
        await s.endSession();
    }
}
exports.tx = tx;
exports.api = express_1.default.Router();
function route(method, path, roles, fn) {
    exports.api[method](path, async (req, res, next) => {
        try {
            if (roles.length &&
                !roles.includes(req.user?.role) &&
                req.user?.role !== "admin")
                fail("Permission denied", 403);
            res.json((await fn(req)) ?? { ok: true });
        }
        catch (e) {
            next(e);
        }
    });
}
exports.route = route;
exports.shopper = ["customer", "catalog", "fulfillment", "support"];
async function audit(s, r, action, target) {
    await (0, exports.col)("audit").insertOne({ _id: (0, exports.id)(), actor: r.user._id, action, target, at: (0, exports.now)() }, { session: s });
}
exports.audit = audit;
