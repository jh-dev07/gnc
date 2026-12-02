"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const throttle_1 = require("./throttle");
const crypto_1 = __importDefault(require("crypto"));
const fs_1 = __importDefault(require("fs"));
const core_1 = require("../core");
const digest = (v) => crypto_1.default.createHash("sha256").update(v).digest("hex");
const secret = () => crypto_1.default.randomBytes(32).toString("hex");
function hash(p) {
    let salt = secret();
    return salt + "." + crypto_1.default.scryptSync(p, salt, 64).toString("hex");
}
function match(p, h) {
    let [salt, key] = h.split(".");
    return crypto_1.default.timingSafeEqual(crypto_1.default.scryptSync(p, salt, 64), Buffer.from(key, "hex"));
}
const email = (x) => {
    const v = (0, core_1.str)(x).toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(v))
        (0, core_1.fail)("Invalid email");
    return v;
};
function password(x) {
    const v = (0, core_1.str)(x, 256);
    if (v.length < 10)
        (0, core_1.fail)("Use at least 10 characters");
    return v;
}
const safe = (u) => {
    if (!u)
        return null;
    const { pass, recovery, ...publicFields } = u;
    return publicFields;
};
async function session(res, uid) {
    const token = secret(), key = digest(token);
    await (0, core_1.col)("sessions").insertOne({
        _id: key,
        uid,
        expires: new Date(Date.now() + 30 * 86400000),
    });
    res.cookie("summit", token, {
        httpOnly: true,
        sameSite: "strict",
        maxAge: 30 * 86400000,
    });
    return key;
}
core_1.api.use(async (r, res, next) => {
    try {
        if (r.method === "POST" && !r.is("application/json"))
            (0, core_1.fail)("JSON required", 415);
        if (r.method === "POST" &&
            r.headers.origin &&
            r.headers.origin !== "http://" + r.headers.host &&
            r.headers.origin !== "https://" + r.headers.host)
            (0, core_1.fail)("Origin mismatch", 403);
        if (r.method === "POST" &&
            ["/login", "/register", "/recover"].includes(r.path))
            await (0, throttle_1.throttle)(r);
        const token = (r.headers.cookie || "").match(/(?:^|; )summit=([a-f0-9]{64})(?:;|$)/)?.[1];
        const s = token &&
            (await (0, core_1.col)("sessions").findOne({
                _id: digest(token),
                expires: { $gt: new Date() },
            }));
        r.sid = s ? s._id : await session(res, null);
        r.user = s?.uid && (await (0, core_1.col)("users").findOne({ _id: s.uid }));
        r.owner = r.user?._id || r.sid;
        next();
    }
    catch (e) {
        next(e);
    }
});
(0, core_1.route)("get", "/me", [], async (r) => ({
    user: safe(r.user),
    setup: !(await (0, core_1.col)("users").findOne({ role: "admin" })),
}));
(0, core_1.route)("post", "/register", [], async (r) => {
    const setup = r.body.setup;
    const recovery = secret();
    const u = {
        _id: (0, core_1.id)(),
        email: email(r.body.email),
        pass: hash(password(r.body.password)),
        recovery: digest(recovery),
        role: setup ? "admin" : "customer",
        points: 0,
        addresses: [],
        wishlist: [],
    };
    await (0, core_1.tx)(async (s) => {
        if (setup) {
            if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(r.socket.remoteAddress) ||
                !fs_1.default.existsSync((process.env.STORE_DATA || "data") + "/setup-key.txt") ||
                (0, core_1.str)(setup) !==
                    fs_1.default
                        .readFileSync((process.env.STORE_DATA || "data") + "/setup-key.txt", "utf8")
                        .trim())
                (0, core_1.fail)("Invalid local setup", 403);
            await (0, core_1.col)("settings").insertOne({ _id: "adminClaimed" }, { session: s });
        }
        await (0, core_1.col)("users").insertOne(u, { session: s });
    });
    return { recovery };
});
(0, core_1.route)("post", "/login", [], async (r) => {
    const u = await (0, core_1.col)("users").findOne({ email: email(r.body.email) });
    if (!u || !match((0, core_1.str)(r.body.password, 256), u.pass))
        (0, core_1.fail)("Invalid credentials", 403);
    await (0, core_1.tx)(async (s) => {
        const cart = await (0, core_1.col)("carts").findOne({ _id: r.sid }, { session: s });
        if (cart && r.sid !== u._id) {
            const own = await (0, core_1.col)("carts").findOne({ _id: u._id }, { session: s });
            const merged = new Map();
            for (const line of [...(own?.lines || []), ...cart.lines])
                merged.set(line.sku, Math.min(99, (merged.get(line.sku) || 0) + line.qty));
            await (0, core_1.col)("carts").updateOne({ _id: u._id }, { $set: { lines: [...merged].map(([sku, qty]) => ({ sku, qty })) } }, { upsert: true, session: s });
            await (0, core_1.col)("carts").deleteOne({ _id: r.sid }, { session: s });
        }
        await (0, core_1.col)("orders").updateMany({ owner: r.sid }, { $set: { owner: u._id } }, { session: s });
        await (0, core_1.col)("sessions").deleteOne({ _id: r.sid }, { session: s });
    });
    await session(r.res, u._id);
    return safe(u);
});
(0, core_1.route)("post", "/logout", [], async (r) => {
    await (0, core_1.col)("sessions").deleteOne({ _id: r.sid });
    r.res.clearCookie("summit");
});
(0, core_1.route)("post", "/recover", [], async (r) => {
    const recovery = secret();
    await (0, core_1.tx)(async (s) => {
        const u = await (0, core_1.col)("users").findOneAndUpdate({ email: email(r.body.email), recovery: digest((0, core_1.str)(r.body.key)) }, {
            $set: {
                pass: hash(password(r.body.password)),
                recovery: digest(recovery),
            },
        }, { session: s });
        if (!u.value)
            (0, core_1.fail)("Invalid recovery credentials", 403);
        await (0, core_1.col)("sessions").deleteMany({ uid: u.value._id }, { session: s });
    });
    return { recovery };
});
(0, core_1.route)("post", "/profile", core_1.shopper, async (r) => {
    await (0, core_1.col)("users").updateOne({ _id: r.owner }, {
        $set: {
            name: (0, core_1.str)(r.body.name),
            addresses: Array.from(new Set([(0, core_1.str)(r.body.address, 500), ...(r.user.addresses || [])])).slice(0, 20),
        },
    });
});
(0, core_1.route)("post", "/wishlist", core_1.shopper, async (r) => {
    const sku = (0, core_1.str)(r.body.sku);
    await (0, core_1.col)("users").updateOne({ _id: r.owner }, r.user.wishlist.includes(sku)
        ? { $pull: { wishlist: sku } }
        : { $addToSet: { wishlist: sku } });
});
