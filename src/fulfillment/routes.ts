import { col, fail, now, route, tx, str, audit } from "../core";
import { release } from "../returns/reverse";
import { recordManual } from "../payments/manual";
import { points } from "../loyalty/ledger";
route("post", "/orders/:id/action", [], async (r) =>
  tx(async (s) => {
    const opt = { session: s },
      o = await col("orders").findOne({ _id: r.params.id }, opt);
    if (!o) fail("Unknown order", 404);
    const a = str(r.body.action);
    const staff = ["admin", "fulfillment"].includes(r.user?.role);
    if (!(staff || (o.owner === r.owner && ["cancel", "request"].includes(a))))
      fail("Permission denied", 403);
    const allowed: any = {
      placed: ["cancel", "prepare"],
      preparing: ["dispatch"],
      ready: ["complete"],
      shipped: ["complete"],
      complete: ["request"],
      requested: ["approve", "reject"],
      approved: ["refund"],
    };
    if (!allowed[o.status]?.includes(a)) fail("Action unavailable", 409);
    const status = {
      cancel: "cancelled",
      prepare: "preparing",
      dispatch: o.quote.mode === "pickup" ? "ready" : "shipped",
      complete: "complete",
      request: "requested",
      approve: "approved",
      reject: "complete",
      refund: "refunded",
    }[a];
    let payment = o.payment,
      tracking = o.tracking || "",
      note = "";
    if (a === "dispatch" && o.quote.mode === "delivery")
      tracking = str(r.body.tracking);
    if (["request", "reject", "refund"].includes(a))
      note = str(r.body.note, 500);
    if (a === "cancel" || a === "approve") await release(s, o, a);
    if (a === "cancel") payment = "void";
    if (a === "complete") {
      payment = "manual payment recorded";
      await recordManual(s, o, r.owner, "collection", "Pay on " + o.quote.mode);
      await points(s, o.owner, o.quote.earn, "earned", o._id);
    }
    if (a === "approve") {
      payment = "manual refund due";
    }
    if (a === "refund") {
      payment = "manual refund recorded";
      await recordManual(s, o, r.owner, "refund", note);
    }
    await col("orders").updateOne(
      { _id: o._id },
      {
        $set: { status, payment, tracking },
        $push: { history: { status, at: now(), note, actor: r.owner } },
      } as any,
      opt,
    );
    if (staff) await audit(s, r, a, o._id);
    return { status, payment };
  }),
);
