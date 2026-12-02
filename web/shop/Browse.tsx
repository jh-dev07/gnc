import React, { useState } from "react";
import { api, money } from "../shared/api";
export function Browse({ data, loc, add, user, act, view, go }: any) {
  const [q, search] = useState(""),
    [sort, order] = useState("featured"),
    [available, stockOnly] = useState(false);
  const [detail, show] = useState("");
  let products = data.products;
  const qty = (sku: string) =>
    data.stock.find((s) => s.sku === sku && s.location === loc)?.qty || 0;
  let item = products.find((p) => p._id === detail);
  const best = new Map(data.best.map((b: any) => [b._id, b.units]));
  let shown = products
    .filter(
      (p) =>
        (view === "Shop" ||
          (view === "Deals" && p.deal) ||
          (view === "Best sellers" && best.has(p._id)) ||
          p.category === view) &&
        [p.name, p.category, p.size]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()) &&
        (!available || qty(p._id) > 0),
    )
    .sort((a, b) =>
      sort === "price"
        ? a.price - b.price
        : sort === "high"
          ? b.price - a.price
          : view === "Best sellers"
            ? Number(best.get(b._id)) - Number(best.get(a._id))
            : a._id.localeCompare(b._id),
    );
  if (item)
    return (
      <section>
        <button className="link" onClick={() => show("")}>
          ← Back to collection
        </button>
        <div className="detail">
          <img src={item.image} />
          <article>
            <small>{item.category}</small>
            <h1>{item.family}</h1>
            <p>{item.description}</p>
            <label>
              Variant
              <select value={detail} onChange={(e) => show(e.target.value)}>
                {products
                  .filter((p) => p.family === item.family)
                  .map((p) => (
                    <option value={p._id} key={p._id}>
                      {p.variant} · {p.size}
                    </option>
                  ))}
              </select>
            </label>
            <h2>{money(item.price)}</h2>
            <p>{qty(detail)} available at your store</p>
            <button disabled={!qty(detail)} onClick={() => add(detail)}>
              Add to bag
            </button>
            {user && (
              <button
                className="link"
                onClick={() => act(() => api("/wishlist", { sku: detail }))}
              >
                {user.wishlist.includes(detail)
                  ? "Remove from wishlist"
                  : "Save to wishlist"}
              </button>
            )}
            <h3>Location availability</h3>
            {data.locations.map((l) => (
              <p key={l._id}>
                {l.name} ·{" "}
                {data.stock.find(
                  (s) => s.location === l._id && s.sku === detail,
                )?.qty || 0}
              </p>
            ))}
          </article>
        </div>
        <h2>Verified reviews</h2>
        {data.reviews
          .filter((r) => r.sku === detail)
          .map((r) => (
            <p key={r._id}>
              {r.rating}/5 · {r.text}
            </p>
          ))}
        {!data.reviews.some((r) => r.sku === detail) && <p>No reviews yet.</p>}
      </section>
    );
  return (
    <>
      {view === "Shop" && (
        <div className="hero">
          <div>
            <small>SUMMIT PROVISIONS</small>
            <h1>
              Fuel for the
              <br />
              long way.
            </h1>
            <p>Shop training staples, daily essentials and trail food.</p>
            <button onClick={() => go("Deals")}>Explore deals →</button>
          </div>
        </div>
      )}
      <section>
        <small>THE FIELD COLLECTION</small>
        <h2>{view === "Shop" ? "Explore the shelves" : view}</h2>
        {view === "Deals" && (
          <p>
            {data.promos
              .map(
                (p) =>
                  p._id +
                  " · " +
                  (p.type === "percent"
                    ? p.value + "% off"
                    : p.type === "fixed"
                      ? money(p.value) + " off"
                      : "second matching unit half off"),
              )
              .join("   /   ")}
          </p>
        )}
        <div className="tools">
          <input
            aria-label="Search"
            placeholder="Search the collection…"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <select
            aria-label="Sort"
            value={sort}
            onChange={(e) => order(e.target.value)}
          >
            <option value="featured">Featured</option>
            <option value="price">Price · low to high</option>
            <option value="high">Price · high to low</option>
          </select>
          <label>
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => stockOnly(e.target.checked)}
            />{" "}
            In stock here
          </label>
        </div>
        <div className="grid">
          {shown.map((p) => (
            <article className="card" key={p._id}>
              <button className="picture" onClick={() => show(p._id)}>
                <img alt={p.family} src={p.image} />
              </button>
              <small>
                {p.category} / {p.size}
              </small>
              <button className="title" onClick={() => show(p._id)}>
                {p.name}
              </button>
              <div className="row">
                <b>{money(p.price)}</b>
                <button disabled={!qty(p._id)} onClick={() => add(p._id)}>
                  {qty(p._id) ? "Add +" : "Sold out"}
                </button>
              </div>
            </article>
          ))}
        </div>
        {!shown.length && (
          <p>
            {view === "Best sellers"
              ? "Rankings appear after the first fulfilled order."
              : "No matching products."}
          </p>
        )}
      </section>
    </>
  );
}
