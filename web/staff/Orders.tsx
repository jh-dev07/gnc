import React from "react";
import { api, form, money } from "../shared/api";
import { Receipt } from "../shop/Bag";
export function Orders({ rows, act, role }: any) {
  return (
    <>
      {rows
        .slice()
        .reverse()
        .map((o) => (
          <details key={o._id}>
            <summary>
              {o.status} · {money(o.quote.total)} · {o.quote.mode} · {o._id}
            </summary>
            <Receipt q={o.quote} />
            <p>
              {o.payment} · {o.quote.location} {o.quote.address} {o.tracking}
            </p>
            {o.history.map((h, i) => (
              <p key={i}>
                {h.at} · {h.status} {h.note}
              </p>
            ))}
            {role !== "support" &&
              (
                {
                  placed: ["prepare", "cancel"],
                  preparing: ["dispatch"],
                  ready: ["complete"],
                  shipped: ["complete"],
                  requested: ["approve", "reject"],
                  approved: ["refund"],
                }[o.status] || []
              ).map((a) => (
                <form
                  key={a}
                  onSubmit={(e) => {
                    const b = form(e);
                    act(() =>
                      api("/orders/" + o._id + "/action", { ...b, action: a }),
                    );
                  }}
                >
                  {a === "dispatch" && o.quote.mode === "delivery" && (
                    <label>
                      Carrier / tracking reference
                      <input required name="tracking" />
                    </label>
                  )}
                  {["refund", "reject"].includes(a) && (
                    <label>
                      {a === "refund" ? "Manual refund reference" : "Reason"}
                      <input required name="note" />
                    </label>
                  )}
                  <button>
                    {{
                      complete: "Record payment and complete",
                      approve: "Accept returned goods and restock",
                      refund: "Record full manual refund",
                      dispatch:
                        o.quote.mode === "pickup"
                          ? "Mark ready for pickup"
                          : "Mark shipped",
                    }[a] || a}
                  </button>
                </form>
              ))}
          </details>
        ))}
    </>
  );
}
