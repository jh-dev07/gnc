const fs = require("fs"),
  path = require("path"),
  { spawn, execFileSync } = require("child_process"),
  { MongoClient } = require("mongodb");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function launch() {
  fs.mkdirSync("data/db", { recursive: true });
  const guard = "data/running.lock",
    stop = "data/stop.request";
  const fd = fs.openSync(guard, "wx");
  fs.writeFileSync(fd, String(process.pid));
  fs.closeSync(fd);
  let mongo, web;
  let exiting = false;
  function shutdown() {
    exiting = true;
  }
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  try {
    fs.rmSync(stop, { force: true });
    const port = process.env.MONGO_PORT || "27419";
    process.env.MONGO_URI =
      "mongodb://127.0.0.1:" + port + "/?replicaSet=summit";
    const bin = path.resolve("runtime/mongo/bin/mongod.exe");
    mongo = spawn(
      bin,
      [
        "--dbpath",
        path.resolve("data/db"),
        "--bind_ip",
        "127.0.0.1",
        "--port",
        port,
        "--replSet",
        "summit",
        "--logpath",
        path.resolve("data/mongo.log"),
        "--logappend",
      ],
      { stdio: "inherit" },
    );
    mongo.on("error", (e) => console.error(e));
    execFileSync(process.execPath, ["scripts/init-db.js"], {
      stdio: "inherit",
      env: { ...process.env, EXPECT_MONGO_PID: String(mongo.pid) },
    });
    if (mongo.exitCode !== null) throw Error("Database process exited");
    process.env.HOST = process.argv.includes("--lan") ? "0.0.0.0" : "127.0.0.1";
    web = spawn(process.execPath, ["build/src/server.js"], {
      stdio: "inherit",
    });
    console.log(
      "Store: http://127.0.0.1:" +
        (process.env.PORT || 5180) +
        "  |  Staff: /staff",
    );
    while (
      !exiting &&
      !fs.existsSync(stop) &&
      web.exitCode === null &&
      mongo.exitCode === null
    )
      await sleep(500);
  } finally {
    if (web && web.exitCode === null) web.kill();
    if (mongo && mongo.exitCode === null) {
      const c = new MongoClient(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 3000,
      });
      try {
        await c.connect();
        if (
          (await c.db("admin").command({ serverStatus: 1 })).pid === mongo.pid
        )
          await c.db("admin").command({ shutdown: 1, timeoutSecs: 5 });
      } catch {
      } finally {
        await c.close();
      }
      for (let i = 0; i < 80 && mongo.exitCode === null; i++) await sleep(250);
    }
    fs.rmSync(guard, { force: true });
    fs.rmSync(stop, { force: true });
  }
}
launch().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
