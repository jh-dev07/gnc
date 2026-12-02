import { MongoClient, ClientSession } from "mongodb";
import crypto from "crypto";
import express from "express";
export const client = new MongoClient(
  process.env.MONGO_URI || "mongodb://127.0.0.1:27419/?replicaSet=summit",
);
export const db = client.db(process.env.STORE_DB || "summit");
export const col = (name: string) => db.collection<any>(name);
export const id = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export function fail(message: string, status = 400): never {
  throw Object.assign(new Error(message), { status });
}
export function str(x: any, max = 180) {
  if (typeof x !== "string" || !x.trim() || x.length > max)
    fail("Invalid text");
  return x.trim();
}
export function num(x: any, min = 0, max = 10000000) {
  if (!Number.isSafeInteger(x) || x < min || x > max) fail("Invalid number");
  return x as number;
}
export async function tx(fn: (s: ClientSession) => Promise<any>) {
  const s = client.startSession();
  try {
    let out: any;
    await s.withTransaction(async () => {
      out = await fn(s);
    });
    return out;
  } finally {
    await s.endSession();
  }
}
export const api = express.Router();
export function route(
  method: "get" | "post",
  path: string,
  roles: string[],
  fn: (req: any) => Promise<any>,
) {
  api[method](path, async (req: any, res, next) => {
    try {
      if (
        roles.length &&
        !roles.includes(req.user?.role) &&
        req.user?.role !== "admin"
      )
        fail("Permission denied", 403);
      res.json((await fn(req)) ?? { ok: true });
    } catch (e) {
      next(e);
    }
  });
}
export const shopper = ["customer", "catalog", "fulfillment", "support"];
export async function audit(
  s: ClientSession,
  r: any,
  action: string,
  target: string,
) {
  await col("audit").insertOne(
    { _id: id(), actor: r.user._id, action, target, at: now() },
    { session: s },
  );
}
