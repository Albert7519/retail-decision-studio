const test = require("node:test");
const assert = require("node:assert/strict");
const { binomial, close, plan, items, defaults: s, weather, capacity } = require("./engine");
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + " vs " + b);

test("binomial weights and means, including the endpoints", () => {
  for (const p of [0, 0.32, 0.75, 1]) {
    const masses = binomial(24, p);
    near(
      masses.reduce((a, b) => a + b),
      1,
    );
    near(
      masses.reduce((a, b, i) => a + b * i, 0),
      24 * p,
    );
  }
});
test("a late delivery cannot serve early demand", () => {
  const r = close(s, 20, 18, 5);
  assert.deepEqual([r.sold, r.waste, r.missed], [17, 15, 6]);
});
test("first-expiring stock sells before later stock", () => {
  const r = close(s, 0, 2, 12);
  assert.deepEqual([r.sold, r.expired, r.missed], [8, 4, 6]);
});
test("enforce the stock identity at close", () => {
  for (let q = 0; q <= capacity; q += 3)
    for (let a = 0; a < 35; a += 2)
      for (let b = 0; b < 33; b += 3) {
        const r = close(s, q, a, b);
        assert.equal(r.sold + r.waste, s.opening + q);
        assert.equal(r.missed + r.sold, a + b);
        near(r.value, r.sold * 26 - q * 15 - r.waste * 2);
      }
});
test("every plan conserves expected units and maximises contribution", () => {
  for (const item of items.keys())
    for (const scenario of Object.keys(weather)) {
      const r = plan({ ...s, item, scenario });
      for (const row of r.options) {
        near(row.sold + row.waste, s.opening + row.q);
        near(row.sold + row.missed, r.demand[0] + r.demand[1]);
        assert.ok(row.value <= r.options[r.best].value + 1e-9);
      }
    }
});
test("with no opening stock, optimum matches discrete newsvendor quantile", () => {
  const [n, m] = items[0].visits;
  const cdf = binomial(m, items[0].rate);
  let sum = 0;
  const best = cdf.findIndex((prob) => (sum += prob) >= (26 - 15) / (26 + s.disposal));
  assert.equal(plan({ ...s, opening: 0, expiring: 0 }).best, best);
});
test("extra waste costs cannot raise the optimal order", () => {
  assert.ok(plan({ ...s, disposal: 9 }).best <= plan(s).best);
});
test("impossible quantities, invalid fees and unknown conditions fail", () => {
  for (const invalid of [
    { opening: -1 },
    { expiring: 13 },
    { disposal: NaN },
    { scenario: "Other" },
    { item: 2.5 },
  ])
    assert.throws(() => plan({ ...s, ...invalid }), RangeError);
  assert.throws(() => close(s, 1, 2, -1), RangeError);
});
