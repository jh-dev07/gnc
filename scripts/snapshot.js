const { MongoClient, BSON } = require("mongodb"),
  fs = require("fs");
async function snapshot(client, name, file) {
  const db = client.db(name),
    collections = await db.listCollections().toArray(),
    bundle = { format: 1, collections: [] },
    s = client.startSession();
  try {
    await s.withTransaction(
      async () => {
        bundle.collections = [];
        for (const { name } of collections) {
          const c = db.collection(name);
          bundle.collections.push({
            name,
            indexes: await c.indexes(),
            documents: await c.find({}, { session: s }).toArray(),
          });
        }
      },
      { readConcern: { level: "snapshot" } },
    );
    fs.writeFileSync(file, BSON.EJSON.stringify(bundle, { relaxed: false }), {
      flag: "wx",
    });
  } finally {
    await s.endSession();
  }
}
async function restore(client, name, file) {
  if (
    !/^[a-zA-Z][a-zA-Z0-9_]{0,50}$/.test(name) ||
    ["admin", "config", "local"].includes(name)
  )
    throw Error("Choose a store database name");
  const bundle = BSON.EJSON.parse(fs.readFileSync(file, "utf8"), {
      relaxed: false,
    }),
    db = client.db(name);
  if (bundle.format != 1 || !Array.isArray(bundle.collections))
    throw Error("Invalid backup");
  if ((await db.listCollections().toArray()).length)
    throw Error("Restore requires an empty destination database");
  for (const c of bundle.collections) {
    await db.createCollection(c.name);
    for (const idx of c.indexes) {
      if (idx.name === "_id_") continue;
      const { key, v, ns, ...opts } = idx;
      await db.collection(c.name).createIndex(key, opts);
    }
  }
  const s = client.startSession();
  try {
    await s.withTransaction(async () => {
      for (const c of bundle.collections)
        if (c.documents.length)
          await db.collection(c.name).insertMany(c.documents, { session: s });
    });
  } finally {
    await s.endSession();
  }
}
module.exports = { snapshot, restore };
if (require.main === module)
  (async () => {
    const [op, file, db] = process.argv.slice(2);
    if (!file) throw Error("Supply a backup filename");
    const client = new MongoClient(
      process.env.MONGO_URI || "mongodb://127.0.0.1:27419/?replicaSet=summit",
    );
    try {
      await client.connect();
      if (op === "backup")
        await snapshot(client, process.env.STORE_DB || "summit", file);
      else if (op === "restore" && db) await restore(client, db, file);
      else throw Error("Supply a new destination database name");
      console.log("Completed", file);
    } finally {
      await client.close();
    }
  })().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
