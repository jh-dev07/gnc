import "./identity";
import express from "express";
import "./checkout/orders";
import fs from "fs";
import crypto from "crypto";
import { client, api } from "./core";
import "./catalog/routes";
import "./fulfillment/routes";
import "./reporting/admin";
import { seed } from "./catalog/seed";
import { renew } from "./subscriptions/jobs";
async function main() {
  await client.connect();
  await seed();
  fs.mkdirSync(process.env.STORE_DATA || "data", { recursive: true });
  if (!fs.existsSync((process.env.STORE_DATA || "data") + "/setup-key.txt"))
    fs.writeFileSync(
      (process.env.STORE_DATA || "data") + "/setup-key.txt",
      crypto.randomBytes(24).toString("hex"),
      { mode: 0o600 },
    );
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "3mb" }));
  app.use("/api", api);
  app.use(express.static("public"));
  app.get("/staff", (_, res) => res.sendFile("staff.html", { root: "public" }));
  app.use((err: any, _req: any, res: any, _next: any) => {
    const status = err.status || (err.code === 11000 ? 409 : 500);
    if (status >= 500) console.error(err);
    res
      .status(status)
      .json({
        error:
          status === 500
            ? "Internal store error"
            : err.code === 11000
              ? "Already exists"
              : err.message,
      });
  });
  app.listen(
    Number(process.env.PORT || 5180),
    process.env.HOST || "127.0.0.1",
    () => console.log("Summit Provisions listening"),
  );
  setInterval(() => renew().catch(console.error), 60000).unref();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
