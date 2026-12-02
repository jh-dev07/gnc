import React, { useEffect, useState } from "react";

import { api } from "../shared/api";
import { Auth } from "../shared/Auth";
import { Orders } from "./Orders";
import { Records } from "./Records";
export function Staff() {
  const [user, set] = useState<any>(null),
    [menu, items] = useState([]),
    [section, page] = useState(""),
    [rows, data] = useState<any>(null),
    [message, msg] = useState("");
  async function load(k: string) {
    let v = await api("/staff/" + k);
    data(v);
    page(k);
  }
  async function refresh() {
    const m = await api("/me");
    set(m.user);
    if (m.user && m.user.role !== "customer") {
      const opts = await api("/staff/menu");
      items(opts);
      await load(section || opts[0]);
    }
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
  return (
    <>
      <header>
        <a className="brand" href="/">
          Summit <i>Operations</i>
        </a>
        {user && (
          <button onClick={() => act(() => api("/logout", {}))}>
            Sign out
          </button>
        )}
      </header>
      <main>
        {message && <p role="status">{message}</p>}
        {!user ? (
          <Auth done={refresh} staff />
        ) : user.role === "customer" ? (
          <p>Staff access required.</p>
        ) : (
          <>
            <nav>
              {menu.map((k) => (
                <button
                  className={section === k ? "current" : ""}
                  key={k}
                  onClick={() => load(k).catch((e) => msg(e.message))}
                >
                  {k}
                </button>
              ))}
            </nav>
            <section>
              <small>STORE OPERATIONS</small>
              <h1>{section}</h1>
              {rows &&
                (section === "orders" ? (
                  <Orders rows={rows} act={act} role={user.role} />
                ) : (
                  <Records
                    key={section}
                    rows={rows}
                    domain={section}
                    role={user.role}
                    act={act}
                  />
                ))}
            </section>
          </>
        )}
      </main>
    </>
  );
}
