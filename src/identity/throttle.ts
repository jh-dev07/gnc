import { col, fail } from "../core";
/** Scope attempts to a source address and a 10-minute window, persisted across restarts. */
export async function throttle(r: any) {
  const bucket = Math.floor(Date.now() / 600000);
  const key = [r.socket.remoteAddress, r.path, bucket].join("/");
  const { value } = await col("attempts").findOneAndUpdate(
    { _id: key },
    {
      $inc: { count: 1 },
      $setOnInsert: { expires: new Date((bucket + 2) * 600000) },
    },
    { upsert: true, returnDocument: "after" },
  );
  if (value.count > 80)
    fail("Too many attempts. Try again in ten minutes.", 429);
}
