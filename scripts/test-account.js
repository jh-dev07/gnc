const assert = require("assert").strict;
module.exports = async function testAccount({
  browser,
  port,
  admin,
  sku,
  db,
  pass,
}) {
  const customer = browser(port);
  await customer("/me");
  await customer("/cart", { lines: [{ sku, qty: 2 }] });
  const account = { email: "extra@example.test", password: pass };
  const { recovery } = await customer("/register", account);
  const user = await customer("/login", account);
  assert.equal((await customer("/cart")).lines[0].qty, 2);
  await customer("/cart/save", {});
  await customer("/cart", { lines: [] });
  await customer("/cart/load", {});
  assert.equal((await customer("/cart")).lines.length, 1);
  await customer("/profile", { name: "Field Shopper", address: "2 Trail Ave" });
  await customer("/profile", {
    name: "Field Shopper",
    address: "3 Summit Ave",
  });
  assert.equal((await customer("/me")).user.addresses.length, 2);
  await customer("/wishlist", { sku });
  assert.deepEqual((await customer("/me")).user.wishlist, [sku]);
  await customer("/tickets", { text: "Can I pick up tomorrow?" });
  const t = (await customer("/account")).tickets[0];
  await admin("/staff/tickets", {
    _id: t._id,
    reply: "Yes, during store hours.",
  });
  assert.equal((await customer("/account")).tickets[0].status, "answered");
  await admin("/staff/users", { _id: user._id, role: "catalog" });
  await customer("/staff/products");
  await customer("/staff/orders", undefined, 403);
  await admin("/staff/users", { _id: user._id, role: "support" });
  await customer("/staff/tickets");
  await customer("/staff/stock", undefined, 403);
  await admin("/staff/users", { _id: user._id, role: "fulfillment" });
  await customer("/staff/stock");
  await customer("/staff/users", undefined, 403);
  const reset = browser(port);
  const next = await reset("/recover", {
    email: account.email,
    key: recovery,
    password: pass + "2",
  });
  assert(next.recovery !== recovery);
  assert(!(await customer("/me")).user);
  await reset(
    "/recover",
    { email: account.email, key: recovery, password: pass },
    403,
  );
  await reset("/login", { email: account.email, password: pass + "2" });
  console.log(
    "PASS guest merge, saved bag, profile, wishlist, tickets, role boundaries and recovery rotation",
  );
};
