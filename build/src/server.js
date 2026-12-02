"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("./identity");
const express_1 = __importDefault(require("express"));
require("./checkout/orders");
const fs_1 = __importDefault(require("fs"));
const crypto_1 = __importDefault(require("crypto"));
const core_1 = require("./core");
require("./catalog/routes");
require("./fulfillment/routes");
require("./reporting/admin");
const seed_1 = require("./catalog/seed");
const jobs_1 = require("./subscriptions/jobs");
async function main() {
    await core_1.client.connect();
    await (0, seed_1.seed)();
    fs_1.default.mkdirSync(process.env.STORE_DATA || "data", { recursive: true });
    if (!fs_1.default.existsSync((process.env.STORE_DATA || "data") + "/setup-key.txt"))
        fs_1.default.writeFileSync((process.env.STORE_DATA || "data") + "/setup-key.txt", crypto_1.default.randomBytes(24).toString("hex"), { mode: 0o600 });
    const app = (0, express_1.default)();
    app.disable("x-powered-by");
    app.use(express_1.default.json({ limit: "3mb" }));
    app.use("/api", core_1.api);
    app.use(express_1.default.static("public"));
    app.get("/staff", (_, res) => res.sendFile("staff.html", { root: "public" }));
    app.use((err, _req, res, _next) => {
        const status = err.status || (err.code === 11000 ? 409 : 500);
        if (status >= 500)
            console.error(err);
        res
            .status(status)
            .json({
            error: status === 500
                ? "Internal store error"
                : err.code === 11000
                    ? "Already exists"
                    : err.message,
        });
    });
    app.listen(Number(process.env.PORT || 5180), process.env.HOST || "127.0.0.1", () => console.log("Summit Provisions listening"));
    setInterval(() => (0, jobs_1.renew)().catch(console.error), 60000).unref();
}
main().catch((e) => {
    console.error(e);
    process.exit(1);
});
