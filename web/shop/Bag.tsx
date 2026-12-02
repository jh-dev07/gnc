import React, { useState } from "react";
import { api, money, requestKey } from "../shared/api";
export function Receipt({ q }: any) {
  return (
    <div className="receipt">
      {q.lines.map((l) => (
        <p key={l.sku}>
          {l.qty} × {l.name} <b>{money(l.price * l.qty)}</b>
        </p>
      ))}
      {[
        ["Subtotal", q.subtotal],
        ["Member savings", -q.memberSavings],
        ["Coupon", -q.discount],
        ["Points applied", -q.redeem],
        ["Tax", q.tax],
        ["Delivery", q.fee],
        ["Total", q.total],
      ].map(([k, v]) => (
        <p key={k}>
          {k}
          <b>{money(Number(v))}</b>
        </p>
      ))}
      <small>{q.earn} points on fulfillment</small>
    </div>
  );
}
export function Bag({ cart, data, loc, user, act, go }: any) {
  const [mode, setMode] = useState("pickup"),
    [address, addr] = useState(user?.addresses[0] || ""),
    [coupon, code] = useState(""),
    [redeem, points] = useState(0),
    [days, freq] = useState(30),
    [first, setFirst] = useState(""),
    [offer, set] = useState<any>(null),
    [key, id] = useState(requestKey);
  let input = {
    lines: cart.lines,
    location: loc,
    mode,
    address,
    coupon,
    redeem,
  };
  const sig = JSON.stringify(input);
  const ready = sig === offer?.sig;
  function change(sku: string, qty: number) {
    act(() =>
      api("/cart", {
        lines: cart.lines
          .map((l) => (l.sku === sku ? { sku, qty } : l))
          .filter((l) => l.qty > 0),
      }),
    );
  }
  return (
    <section>
      <h1>Your bag</h1>
      {cart.lines.map((l) => (
        <div className="row line" key={l.sku}>
          <span>
            {data.products.find((p) => p._id === l.sku)?.name || l.sku}
          </span>
          <div>
            <button
              aria-label="Decrease"
              onClick={() => change(l.sku, l.qty - 1)}
            >
              −
            </button>{" "}
            {l.qty}{" "}
            <button
              aria-label="Increase"
              onClick={() => change(l.sku, l.qty + 1)}
            >
              +
            </button>
          </div>
        </div>
      ))}
      {user && (
        <div className="links">
          {["save", "load"].map((a) => (
            <button key={a} onClick={() => act(() => api("/cart/" + a, {}))}>
              {a === "save" ? "Save bag" : "Restore saved bag"}
            </button>
          ))}
        </div>
      )}
      {!!cart.lines.length && (
        <>
          <h2>Checkout</h2>
          <div className="tools">
            <label>
              Fulfillment
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                <option>pickup</option>
                <option>delivery</option>
              </select>
            </label>
            {mode === "delivery" && (
              <label>
                Delivery address
                <input
                  list="addresses"
                  value={address}
                  onChange={(e) => addr(e.target.value)}
                />
                <datalist id="addresses">
                  {user?.addresses.map((a) => <option key={a} value={a} />)}
                </datalist>
              </label>
            )}
            <label>
              Coupon
              <input value={coupon} onChange={(e) => code(e.target.value)} />
            </label>
            {user && (
              <label>
                Redeem points
                <input
                  type="number"
                  min="0"
                  value={redeem}
                  onChange={(e) => points(+e.target.value)}
                />
              </label>
            )}
          </div>
          <button
            onClick={() =>
              act(async () => {
                const result = await api("/quote", input);
                set({ ...result, sig });
                id(requestKey());
              })
            }
          >
            Review order total
          </button>
          {ready && (
            <>
              <Receipt q={offer.quote} />
              <button
                onClick={() =>
                  act(async () => {
                    await api("/checkout", {
                      ...input,
                      key,
                      token: offer.token,
                    });
                    go("Account");
                  })
                }
              >
                Confirm · pay {money(offer.quote.total)} on {mode}
              </button>
            </>
          )}
          {user && (
            <>
              <h3>Recurring order</h3>
              <label>
                Frequency in days
                <input
                  type="number"
                  min="7"
                  max="90"
                  value={days}
                  onChange={(e) => freq(+e.target.value)}
                />
              </label>
              <label>
                First order date (optional)
                <input
                  type="date"
                  value={first}
                  onChange={(e) => setFirst(e.target.value)}
                />
              </label>
              <button
                onClick={() =>
                  act(async () => {
                    await api("/subscriptions", { ...input, days, first });
                    go("Account");
                  })
                }
              >
                Schedule this bag
              </button>
              <p>
                By default the first order runs after one interval at
                then-current prices. Coupons and points are excluded.
              </p>
            </>
          )}
        </>
      )}
      {!cart.lines.length && <p>Your bag is empty.</p>}
    </section>
  );
}
