const { MongoClient } = require("mongodb");
(async () => {
  const port = Number(process.env.MONGO_PORT || 27419),
    host = "127.0.0.1:" + port;
  const c = new MongoClient("mongodb://" + host + "/?directConnection=true", {
    serverSelectionTimeoutMS: 60000,
  });
  try {
    await c.connect();
    const admin = c.db("admin");
    if (
      process.env.EXPECT_MONGO_PID &&
      (await admin.command({ serverStatus: 1 })).pid !==
        Number(process.env.EXPECT_MONGO_PID)
    )
      throw Error("Port belongs to another MongoDB process");
    try {
      await admin.command({
        replSetInitiate: { _id: "summit", members: [{ _id: 0, host }] },
      });
    } catch (e) {
      if (e.code !== 23) throw e;
    }
    for (let i = 0; i < 120; i++) {
      if ((await admin.command({ hello: 1 })).isWritablePrimary) return;
      await new Promise((r) => setTimeout(r, 500));
    }
    throw Error("Primary election timed out");
  } finally {
    await c.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
