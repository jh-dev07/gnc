/* Launch isolated real databases and web servers on loopback; never use live store data. */
const fs = require("fs"),
  os = require("os"),
  path = require("path"),
  http = require("http"),
  net = require("net"),
  assert = require("assert").strict;
const { spawn, execFileSync } = require("child_process"),
  { MongoClient } = require("mongodb");
const { snapshot, restore } = require("./snapshot");
const root = path.resolve(__dirname, ".."),
  temp = fs.mkdtempSync(path.join(os.tmpdir(), "summit-test-")),
  children = [],
  clients = [];
const bin =
    process.env.TEST_MONGOD || path.join(root, "runtime/mongo/bin/mongod.exe"),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function processStart(exe, args, env) {
  const fd = fs.openSync(path.join(temp, "process.log"), "a");
  const p = spawn(exe, args, {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: ["ignore", fd, fd],
  });
  fs.closeSync(fd);
  children.push(p);
  return p;
}
async function port() {
  const s = net.createServer();
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  const n = s.address().port;
  await new Promise((r) => s.close(r));
  return n;
}
async function database(label) {
  const n = await port(),
    folder = path.join(temp, label);
  fs.mkdirSync(folder);
  const uri = "mongodb://127.0.0.1:" + n + "/?replicaSet=summit";
  const args = [
    "--dbpath",
    folder,
    "--port",
    String(n),
    "--bind_ip",
    "127.0.0.1",
    "--replSet",
    "summit",
    "--oplogSize",
    "100",
  ];
  if (process.platform !== "win32") args.push("--nounixsocket");
  processStart(bin, args, {});
  execFileSync(process.execPath, [path.join(root, "scripts/init-db.js")], {
    env: { ...process.env, MONGO_PORT: String(n) },
  });
  const c = new MongoClient(uri);
  await c.connect();
  clients.push(c);
  return { c, uri };
}
function browser(n) {
  let cookie = "";
  return async function req(p, body, expected = 200) {
    const response = await new Promise((resolve, reject) => {
      const q = http.request(
        {
          hostname: "127.0.0.1",
          port: n,
          path: "/api" + p,
          method: body === undefined ? "GET" : "POST",
          headers: { "Content-Type": "application/json", Cookie: cookie },
        },
        (r) => {
          if (r.headers["set-cookie"])
            cookie = r.headers["set-cookie"].slice(-1)[0].split(";")[0];
          let raw = "";
          r.on("data", (b) => (raw += b));
          r.on("end", () =>
            resolve({ status: r.statusCode, value: JSON.parse(raw) }),
          );
        },
      );
      q.on("error", reject);
      q.end(body === undefined ? undefined : JSON.stringify(body));
    });
    if (expected !== null)
      assert.equal(
        response.status,
        expected,
        p + " " + JSON.stringify(response.value),
      );
    return expected === null ? response : response.value;
  };
}
async function test() {
  const { c, uri } = await database("primary"),
    n = await port(),
    env = {
      PORT: String(n),
      MONGO_URI: uri,
      STORE_DATA: temp,
      STORE_DB: "acceptance",
    };
  let web;
  async function start() {
    web = processStart(process.execPath, ["build/src/server.js"], env);
    for (let i = 0; i < 200; i++) {
      try {
        await browser(n)("/me");
        return;
      } catch (e) {
        if (web.exitCode !== null)
          throw Error(
            fs
              .readFileSync(path.join(temp, "process.log"), "utf8")
              .slice(-2000),
          );
        await sleep(100);
      }
    }
    throw Error("Web startup timed out");
  }
  await start();
  const admin = browser(n),
    alice = browser(n),
    bob = browser(n),
    db = c.db("acceptance");
  const pass = "Trailhead-long-password";
  async function register(req, email, extra = {}) {
    await req("/register", { email, password: pass, ...extra });
    return req("/login", { email, password: pass });
  }
  await register(admin, "ops@example.test", {
    setup: fs.readFileSync(path.join(temp, "setup-key.txt"), "utf8"),
  });
  const u = await register(alice, "alice@example.test");
  await register(bob, "bob@example.test");
  await alice("/staff/orders", undefined, 403);
  console.log("PASS identity, local admin claim and staff authorization");
  const catalog = await alice("/catalog"),
    sku = catalog.products[0]._id;
  assert.equal(catalog.products.length, 63);
  await require("./test-account")({ browser, port: n, admin, sku, db, pass });
  const inv = async (loc) =>
    (await db.collection("stock").findOne({ _id: loc + "/" + sku })).qty;
  const bQty = await inv("loc1");
  assert.equal(await inv("loc0"), 1);
  const base = { location: "loc0", mode: "pickup", lines: [{ sku, qty: 1 }] };
  async function place(req, input, key) {
    const { token, quote } = await req("/quote", input);
    const args = { ...input, token, key };
    return { result: await req("/checkout", args, null), args, quote };
  }
  const races = await Promise.all([
    place(alice, base, "race-a"),
    place(bob, base, "race-b"),
  ]);
  assert.deepEqual(races.map((x) => x.result.status).sort(), [200, 409]);
  assert.equal(await inv("loc0"), 0);
  assert.equal(await inv("loc1"), bQty);
  const winner = races.find((x) => x.result.status === 200).result.value;
  const action = (req, o, a, extra = {}) =>
    req("/orders/" + o._id + "/action", { action: a, ...extra });
  await action(admin, winner, "cancel");
  assert.equal(await inv("loc0"), 1);
  console.log(
    "PASS competing checkouts, location isolation and cancellation restock",
  );
  await alice("/membership", {});
  const input = {
    ...base,
    location: "loc1",
    coupon: "PAIR",
    lines: [{ sku, qty: 2 }],
  };
  const sale = await place(alice, input, "member");
  assert.equal(sale.result.status, 200);
  const o = sale.result.value;
  assert.deepEqual(o.quote, sale.quote);
  assert(o.quote.discount > 0 && o.quote.memberSavings > 0);
  assert.equal((await alice("/checkout", sale.args))._id, o._id);
  assert.equal(await inv("loc1"), bQty - 2);
  assert.equal(
    await db.collection("movements").countDocuments({ reference: o._id }),
    1,
  );
  for (const a of ["prepare", "dispatch", "complete"])
    await action(admin, o, a);
  assert.equal((await alice("/me")).user.points, o.quote.earn);
  await alice("/reviews", { sku, text: "Matches the description", rating: 5 });
  assert.equal((await admin("/staff/reports")).collectedCents, o.quote.total);
  console.log(
    "PASS quote, receipt, idempotency, manual pickup payment, reports and loyalty",
  );
  await action(alice, o, "request", { note: "Unopened" });
  await action(admin, o, "approve");
  await action(admin, o, "refund", { note: "Till 104" });
  assert.equal(await inv("loc1"), bQty);
  assert.equal((await alice("/me")).user.points, 0);
  assert.equal((await admin("/staff/reports")).collectedCents, 0);
  const d = await place(
    alice,
    { ...base, location: "loc1", mode: "delivery", address: "1 Field Road" },
    "delivery",
  );
  assert.equal(d.result.status, 200);
  for (const a of ["prepare", "dispatch", "complete"])
    await action(admin, d.result.value, a, { tracking: "LOCAL-001" });
  console.log(
    "PASS return approval, manual refund, points reversal and delivery",
  );
  const earned = (await alice("/me")).user.points;
  assert(earned > 0);
  const redeemed = await place(
    alice,
    { ...base, location: "loc1", redeem: earned, coupon: "TRAIL5" },
    "redeem",
  );
  assert.equal(redeemed.result.value.quote.redeem, earned);
  assert.equal((await alice("/me")).user.points, 0);
  await action(alice, redeemed.result.value, "cancel");
  assert.equal((await alice("/me")).user.points, earned);
  assert.equal(
    (await admin("/staff/payments")).filter((p) => p.order === o._id).length,
    2,
  );
  console.log("PASS fixed coupon, points redemption and cancellation reversal");
  await alice("/subscriptions", { ...base, location: "loc1", days: 14 });
  const sub = await db.collection("subscriptions").findOne({ owner: u._id }),
    subPath = "/subscriptions/" + sub._id;
  await alice(subPath, { action: "skip" });
  await alice(subPath, { action: "pause" });
  assert.equal(
    (await db.collection("subscriptions").findOne({ _id: sub._id })).state,
    "paused",
  );
  await alice(subPath, { action: "resume" });
  const run = () =>
    new Promise((resolve, reject) => {
      const p = processStart(
        process.execPath,
        [
          "-e",
          "const {client}=require('./build/src/core');const {renew}=require('./build/src/subscriptions/jobs');renew().then(()=>client.close()).catch(e=>{console.error(e);process.exit(1)})",
        ],
        env,
      );
      p.on("exit", (code) => (code ? reject(Error("job failed")) : resolve()));
    });
  const past = "2020-01-01T00:00:00.000Z";
  await db
    .collection("subscriptions")
    .updateOne({ _id: sub._id }, { $set: { next: past } });
  await Promise.all([run(), run()]);
  assert.equal(
    await db
      .collection("orders")
      .countDocuments({ key: "renew/" + sub._id + "/" + past }),
    1,
  );
  await db.collection("subscriptions").updateOne(
    { _id: sub._id },
    {
      $set: {
        next: "2020-02-01T00:00:00.000Z",
        "input.lines": [{ sku, qty: 99 }],
      },
    },
  );
  await run();
  assert.match(
    (await db.collection("subscriptions").findOne({ _id: sub._id })).error,
    /stock/,
  );
  await alice(subPath, { action: "cancel" });
  console.log(
    "PASS subscription concurrency, downtime, skip/pause/resume/cancel and stock retry",
  );
  await new Promise((resolve) => {
    web.once("exit", resolve);
    web.kill();
  });
  await start();
  const fresh = browser(n);
  await fresh("/login", { email: "alice@example.test", password: pass });
  assert((await fresh("/account")).orders.some((x) => x._id === o._id));
  const file = path.join(temp, "snapshot.json");
  await snapshot(c, "acceptance", file);
  const second = await database("secondary");
  await restore(second.c, "restored", file);
  for (const name of ["orders", "stock", "ledger", "movements"])
    assert.deepEqual(
      await second.c
        .db("restored")
        .collection(name)
        .find()
        .sort({ _id: 1 })
        .toArray(),
      await db.collection(name).find().sort({ _id: 1 }).toArray(),
    );
  console.log(
    "PASS web restart, fresh login and restore into independent mongod",
  );
  if (process.env.TEST_BROWSER_DRIVER)
    execFileSync(
      process.env.TEST_BROWSER_NODE || process.execPath,
      [process.env.TEST_BROWSER_DRIVER],
      {
        env: { ...process.env, TEST_URL: "http://127.0.0.1:" + n },
        stdio: "inherit",
      },
    );
}
test()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    for (const c of clients) {
      try {
        await c.db("admin").command({ shutdown: 1, timeoutSecs: 0 });
      } catch {}
      await c.close();
    }
    for (const p of children) if (p.exitCode === null && !p.killed) p.kill();
    if (process.exitCode) console.error("Diagnostics:", temp);
    else {
      await sleep(500);
      try {
        fs.rmSync(temp, { recursive: true, force: true });
      } catch {}
    }
  });
