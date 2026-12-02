import React from "react";
import { Auth } from "../shared/Auth";
import { api, form, money } from "../shared/api";
import { Receipt } from "./Bag";
export function Account({ user, account, data, act, refresh, add }: any) {
  const send = (e: any, path: string, extra: any = {}) => {
    const b = form(e);
    act(() => api(path, { ...b, ...extra }));
  };
  return (
    <section>
      <h1>Your account</h1>
      {!user ? (
        <Auth done={refresh} />
      ) : (
        <>
          <p>
            {user.email} ·{" "}
            {user.expires > new Date().toISOString()
              ? "Summit Plus through " + user.expires.slice(0, 10)
              : "Standard member"}{" "}
            · {user.points} points
          </p>
          <p>
            Summit Plus enrollment is free. The current term is{" "}
            {data.membership.duration} days with {data.membership.discount}% off
            merchandise. Renew during the last 30 days.
          </p>
          <div className="links">
            <button onClick={() => act(() => api("/membership", {}))}>
              Enroll or renew Summit Plus
            </button>
            <button onClick={() => act(() => api("/logout", {}))}>
              Sign out
            </button>
          </div>
          <details>
            <summary>Profile &amp; address</summary>
            <form onSubmit={(e) => send(e, "/profile")}>
              <label>
                Name
                <input name="name" defaultValue={user.name} required />
              </label>
              <label>
                Default address
                <input
                  name="address"
                  defaultValue={user.addresses[0]}
                  required
                />
              </label>
              <button>Save profile</button>
            </form>
          </details>
          <details>
            <summary>Wishlist ({user.wishlist.length})</summary>
            {user.wishlist.map((s) => (
              <p key={s}>
                {data.products.find((p) => p._id === s)?.name || s}{" "}
                <button onClick={() => add(s)}>Add to bag</button>{" "}
                <button onClick={() => act(() => api("/wishlist", { sku: s }))}>
                  Remove
                </button>
              </p>
            ))}
          </details>
          <details>
            <summary>Points history</summary>
            {account.ledger.map((l) => (
              <p key={l._id}>
                {l.at.slice(0, 10)} · {l.reason} · {l.delta}
              </p>
            ))}
          </details>
        </>
      )}
      <h2>Orders &amp; receipts</h2>
      {!account.orders.length && <p>No orders yet.</p>}
      {account.orders.map((o) => (
        <details key={o._id}>
          <summary>
            {o.at.slice(0, 10)} · {money(o.quote.total)} · {o.status}
          </summary>
          <p>
            Receipt {o._id} · {o.payment}
          </p>
          <p>
            {o.quote.mode} ·{" "}
            {data.locations.find((l) => l._id === o.quote.location)?.name}{" "}
            {o.quote.address} {o.tracking}
          </p>
          <Receipt q={o.quote} />
          {o.history.map((h, i) => (
            <p key={i}>
              {h.at} · {h.status} {h.note}
            </p>
          ))}
          {o.status === "placed" && (
            <button
              onClick={() =>
                act(() =>
                  api("/orders/" + o._id + "/action", { action: "cancel" }),
                )
              }
            >
              Cancel order
            </button>
          )}
          {o.status === "complete" && (
            <>
              <form
                onSubmit={(e) =>
                  send(e, "/orders/" + o._id + "/action", { action: "request" })
                }
              >
                <label>
                  Reason for full return
                  <input name="note" required />
                </label>
                <button>Request return</button>
              </form>
              {user && (
                <form
                  onSubmit={(e) => {
                    const v = form(e);
                    act(() =>
                      api("/reviews", { ...v, rating: Number(v.rating) }),
                    );
                  }}
                >
                  <label>
                    Review purchased item
                    <select name="sku">
                      {o.quote.lines.map((l) => (
                        <option key={l.sku} value={l.sku}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Rating
                    <select name="rating">
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Review
                    <input name="text" required />
                  </label>
                  <button>Publish verified review</button>
                </form>
              )}
            </>
          )}
        </details>
      ))}
      {user && (
        <>
          <h2>Recurring orders</h2>
          {account.subscriptions.map((s) => (
            <article key={s._id}>
              <p>
                {s.input.lines.map((l) => l.qty + " × " + l.sku).join(", ")} ·
                every {s.days} days · {s.state} · next {s.next.slice(0, 10)}{" "}
                {s.error}
              </p>
              <div className="links">
                {(s.state === "active"
                  ? ["skip", "pause", "cancel"]
                  : s.state === "paused"
                    ? ["resume", "cancel"]
                    : []
                ).map((a) => (
                  <button
                    key={a}
                    onClick={() =>
                      act(() => api("/subscriptions/" + s._id, { action: a }))
                    }
                  >
                    {a}
                  </button>
                ))}
              </div>
            </article>
          ))}
          <h2>Customer support</h2>
          <form onSubmit={(e) => send(e, "/tickets")}>
            <label>
              How can we help?
              <textarea name="text" required />
            </label>
            <button>Open ticket</button>
          </form>
          {account.tickets.map((t) => (
            <p key={t._id}>
              {t.text} · {t.status} {t.reply}
            </p>
          ))}
        </>
      )}
    </section>
  );
}
