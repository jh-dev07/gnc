import React, { useEffect, useState } from "react";

import { api } from "../shared/api";
import { Browse } from "./Browse";
import { Bag } from "./Bag";
import { Account } from "./Account";
export function Shop() {
  const [state, set] = useState<any>(null),
    [view, go] = useState("Shop"),
    [loc, location] = useState("loc0"),
    [message, msg] = useState("");
  async function refresh() {
    const m = await api("/me");
    const [data, cart, account] = await Promise.all([
      api("/catalog"),
      api("/cart"),
      api("/account"),
    ]);
    set({ user: m.user, data, cart, account });
  }
  useEffect(() => {
    refresh().catch((e) => msg(e.message));
  }, []);
  async function act(fn: any) {
    try {
      await fn();
      await refresh();
      msg("Saved.");
    } catch (e) {
      msg(e.message);
    }
  }
  function add(sku: string) {
    act(() => {
      const lines = state.cart.lines.slice();
      const i = lines.findIndex((l) => l.sku === sku);
      if (i < 0) lines.push({ sku, qty: 1 });
      else lines[i] = { sku, qty: lines[i].qty + 1 };
      return api("/cart", { lines });
    });
  }
  if (!state) return <p>{message || "Opening Summit Provisions…"}</p>;
  const props = { ...state, act, refresh, add, loc, view, go };
  return (
    <>
      <aside>FIELD CLUB · Member pricing with Summit Plus</aside>
      <header>
        <button className="brand" onClick={() => go("Shop")}>
          Summit <i>Provisions</i>
        </button>
        <div className="tools">
          <select
            aria-label="Your store"
            value={loc}
            onChange={(e) => location(e.target.value)}
          >
            {state.data.locations.map((l) => (
              <option key={l._id} value={l._id}>
                {l.name}
              </option>
            ))}
          </select>
          <button className="link" onClick={() => go("Account")}>
            Account
          </button>
          <button onClick={() => go("Bag")}>
            Bag ({state.cart.lines.reduce((n, l) => n + l.qty, 0)})
          </button>
        </div>
      </header>
      <nav>
        {[
          "Shop",
          "Deals",
          "Best sellers",
          ...state.data.categories.map((c) => c._id),
        ].map((x) => (
          <button
            className={view === x ? "current" : ""}
            key={x}
            onClick={() => go(x)}
          >
            {state.data.categories.find((c) => c._id === x)?.name || x}
          </button>
        ))}
      </nav>
      <main>
        {message && (
          <div role="status" className="notice">
            {message}
            <button aria-label="Dismiss" onClick={() => msg("")}>
              ×
            </button>
          </div>
        )}
        {view === "Account" ? (
          <Account {...props} />
        ) : view === "Bag" ? (
          <Bag {...props} />
        ) : (
          <Browse key={view} {...props} />
        )}
      </main>
      <footer>
        Summit Provisions · <a href="/staff">Staff entrance</a>
      </footer>
    </>
  );
}
