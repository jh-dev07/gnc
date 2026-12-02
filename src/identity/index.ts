import { throttle } from "./throttle";
import crypto from "crypto";
import fs from "fs";
import { api, col, fail, id, now, route, shopper, str, tx } from "../core";
const digest = (v: string) =>
  crypto.createHash("sha256").update(v).digest("hex");
const secret = () => crypto.randomBytes(32).toString("hex");
function hash(p: string) {
  let salt = secret();
  return salt + "." + crypto.scryptSync(p, salt, 64).toString("hex");
}
function match(p: string, h: string) {
  let [salt, key] = h.split(".");
  return crypto.timingSafeEqual(
    crypto.scryptSync(p, salt, 64),
    Buffer.from(key, "hex"),
  );
}
const email = (x: any) => {
  const v = str(x).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(v)) fail("Invalid email");
  return v;
};
function password(x: any) {
  const v = str(x, 256);
  if (v.length < 10) fail("Use at least 10 characters");
  return v;
}
const safe = (u: any) => {
  if (!u) return null;
  const { pass, recovery, ...publicFields } = u;
  return publicFields;
};
async function session(res: any, uid: string | null) {
  const token = secret(),
    key = digest(token);
  await col("sessions").insertOne({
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
api.use(async (r: any, res, next) => {
  try {
    if (r.method === "POST" && !r.is("application/json"))
      fail("JSON required", 415);
    if (
      r.method === "POST" &&
      r.headers.origin &&
      r.headers.origin !== "http://" + r.headers.host &&
      r.headers.origin !== "https://" + r.headers.host
    )
      fail("Origin mismatch", 403);
    if (
      r.method === "POST" &&
      ["/login", "/register", "/recover"].includes(r.path)
    )
      await throttle(r);
    const token = (r.headers.cookie || "").match(
      /(?:^|; )summit=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    const s =
      token &&
      (await col("sessions").findOne({
        _id: digest(token),
        expires: { $gt: new Date() },
      }));
    r.sid = s ? s._id : await session(res, null);
    r.user = s?.uid && (await col("users").findOne({ _id: s.uid }));
    r.owner = r.user?._id || r.sid;
    next();
  } catch (e) {
    next(e);
  }
});
route("get", "/me", [], async (r) => ({
  user: safe(r.user),
  setup: !(await col("users").findOne({ role: "admin" })),
}));
route("post", "/register", [], async (r) => {
  const setup = r.body.setup;
  const recovery = secret();
  const u = {
    _id: id(),
    email: email(r.body.email),
    pass: hash(password(r.body.password)),
    recovery: digest(recovery),
    role: setup ? "admin" : "customer",
    points: 0,
    addresses: [],
    wishlist: [],
  };
  await tx(async (s) => {
    if (setup) {
      if (
        !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
          r.socket.remoteAddress,
        ) ||
        !fs.existsSync((process.env.STORE_DATA || "data") + "/setup-key.txt") ||
        str(setup) !==
          fs
            .readFileSync(
              (process.env.STORE_DATA || "data") + "/setup-key.txt",
              "utf8",
            )
            .trim()
      )
        fail("Invalid local setup", 403);
      await col("settings").insertOne({ _id: "adminClaimed" }, { session: s });
    }
    await col("users").insertOne(u, { session: s });
  });
  return { recovery };
});
route("post", "/login", [], async (r) => {
  const u = await col("users").findOne({ email: email(r.body.email) });
  if (!u || !match(str(r.body.password, 256), u.pass))
    fail("Invalid credentials", 403);
  await tx(async (s) => {
    const cart = await col("carts").findOne({ _id: r.sid }, { session: s });
    if (cart && r.sid !== u._id) {
      const own = await col("carts").findOne({ _id: u._id }, { session: s });
      const merged = new Map<string, number>();
      for (const line of [...(own?.lines || []), ...cart.lines])
        merged.set(
          line.sku,
          Math.min(99, (merged.get(line.sku) || 0) + line.qty),
        );
      await col("carts").updateOne(
        { _id: u._id },
        { $set: { lines: [...merged].map(([sku, qty]) => ({ sku, qty })) } },
        { upsert: true, session: s },
      );
      await col("carts").deleteOne({ _id: r.sid }, { session: s });
    }
    await col("orders").updateMany(
      { owner: r.sid },
      { $set: { owner: u._id } },
      { session: s },
    );
    await col("sessions").deleteOne({ _id: r.sid }, { session: s });
  });
  await session(r.res, u._id);
  return safe(u);
});
route("post", "/logout", [], async (r) => {
  await col("sessions").deleteOne({ _id: r.sid });
  r.res.clearCookie("summit");
});
route("post", "/recover", [], async (r) => {
  const recovery = secret();
  await tx(async (s) => {
    const u = await col("users").findOneAndUpdate(
      { email: email(r.body.email), recovery: digest(str(r.body.key)) },
      {
        $set: {
          pass: hash(password(r.body.password)),
          recovery: digest(recovery),
        },
      },
      { session: s },
    );
    if (!u.value) fail("Invalid recovery credentials", 403);
    await col("sessions").deleteMany({ uid: u.value._id }, { session: s });
  });
  return { recovery };
});
route("post", "/profile", shopper, async (r) => {
  await col("users").updateOne(
    { _id: r.owner },
    {
      $set: {
        name: str(r.body.name),
        addresses: Array.from(
          new Set([str(r.body.address, 500), ...(r.user.addresses || [])]),
        ).slice(0, 20),
      },
    },
  );
});
route("post", "/wishlist", shopper, async (r) => {
  const sku = str(r.body.sku);
  await col("users").updateOne(
    { _id: r.owner },
    r.user.wishlist.includes(sku)
      ? ({ $pull: { wishlist: sku } } as any)
      : { $addToSet: { wishlist: sku } },
  );
});
