import React, { useState } from "react";
import { api, form, money } from "../shared/api";
const defaults: any = {
  products: {
    _id: "",
    name: "",
    category: "Protein",
    family: "",
    variant: "",
    size: "",
    description: "",
    price: 1999,
    image: "/images/0.png",
    active: true,
    deal: false,
  },
  categories: { _id: "", name: "" },
  locations: { _id: "", name: "" },
  stock: { _id: "adjust", location: "loc0", sku: "", delta: 1, reason: "" },
  promos: {
    _id: "",
    type: "percent",
    value: 10,
    min: 0,
    start: "2026-01-01",
    end: "2099-12-31",
    active: true,
  },
  settings: { _id: "membership", discount: 8, duration: 365 },
  users: { _id: "", role: "customer" },
  reviews: { _id: "", visible: true },
  tickets: { _id: "", reply: "" },
};
export function Records({ domain, rows, act, role }: any) {
  const [edit, set] = useState<any>(null),
    [photo, pic] = useState(""),
    [query, search] = useState("");
  const isEditable =
    defaults[domain] && (domain !== "users" || role === "admin");
  function open(r: any) {
    pic("");
    set(
      Object.fromEntries(
        Object.entries(defaults[domain]).map(([k, v]) => [k, r?.[k] ?? v]),
      ),
    );
  }
  if (domain === "reports")
    return (
      <>
        <h2>{money(rows.collectedCents)} collected</h2>
        <p>{rows.orderCount} orders</p>
        <h3>Best sellers by units</h3>
        {rows.bestSellers.map(([name, n]) => (
          <p key={name}>
            {name} · {n}
          </p>
        ))}
        <h3>Low stock by location</h3>
        {rows.lowStock.map((s) => (
          <p key={s._id}>
            {s.location} · {s.sku} · {s.qty} left
          </p>
        ))}
      </>
    );
  return (
    <>
      <div className="tools">
        <input
          aria-label="Filter records"
          placeholder="Find a record…"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {["products", "categories", "locations", "promos", "stock"].includes(
          domain,
        ) && (
          <button onClick={() => open(null)}>
            {domain === "stock" ? "Receive / adjust stock" : "Create record"}
          </button>
        )}
      </div>
      {edit && (
        <form
          className="editor"
          key={edit._id}
          onSubmit={(e) => {
            const data = form(e),
              out: any = {};
            for (const [k, v] of Object.entries(edit))
              out[k] =
                typeof v === "number"
                  ? Number(data[k])
                  : typeof v === "boolean"
                    ? data[k] === "on"
                    : data[k];
            if (photo) out.image = photo;
            act(async () => {
              await api("/staff/" + domain, out);
              set(null);
            });
          }}
        >
          {Object.entries(edit).map(([k, v]) => (
            <label key={k}>
              {k}
              {typeof v === "boolean" ? (
                <input type="checkbox" name={k} defaultChecked={v} />
              ) : k === "role" || k === "type" ? (
                <select name={k} defaultValue={String(v)}>
                  {(k === "role"
                    ? ["customer", "admin", "catalog", "fulfillment", "support"]
                    : ["percent", "fixed", "pair"]
                  ).map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              ) : (
                <input
                  name={k}
                  type={typeof v === "number" ? "number" : "text"}
                  required={k !== "image"}
                  defaultValue={String(v)}
                  readOnly={k === "_id" && !!v}
                />
              )}
            </label>
          ))}
          {domain === "products" && (
            <label>
              Replace photo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = () => pic(String(reader.result));
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </label>
          )}
          <button>Save changes</button>
          <button type="button" onClick={() => set(null)}>
            Close
          </button>
        </form>
      )}
      {rows
        .filter((r) =>
          JSON.stringify({ ...r, image: undefined })
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .map((r) => (
          <details key={r._id}>
            <summary>
              {r.name || r.email || r.text || r._id}{" "}
              {domain === "stock" && " · " + r.qty + " units"}
            </summary>
            <dl>
              {Object.entries(r)
                .filter(([k]) => k !== "image")
                .map(([k, v]) => (
                  <React.Fragment key={k}>
                    <dt>{k}</dt>
                    <dd>
                      {typeof v === "object" ? JSON.stringify(v) : String(v)}
                    </dd>
                  </React.Fragment>
                ))}
            </dl>
            {isEditable && (
              <button onClick={() => open(r)}>
                {domain === "stock" ? "Adjust stock" : "Edit"}
              </button>
            )}
          </details>
        ))}
    </>
  );
}
