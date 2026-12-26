const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { defaults, weather, plan } = require("./engine.js");
const { marginal, audit } = require("./stress.js");
test("Marginal units reproduce all finite differences", () => {
  for (const item of [0, 1, 2])
    for (const scenario of Object.keys(weather))
      for (const [opening, expiring] of [
        [0, 0],
        [12, 6],
        [12, 0],
        [24, 24],
      ]) {
        const s = { ...defaults, item, scenario, opening, expiring },
          p = plan(s);
        let prev = Infinity;
        for (let q = 0; q < p.options.length - 1; q++) {
          const m = marginal(s, q);
          assert(
            Math.abs(m.delta - (p.options[q + 1].value - p.options[q].value)) <
              1e-8,
          );
          assert(m.delta <= prev + 1e-8);
          prev = m.delta;
        }
      }
});
test("Fixed order chosen before the weather is known", () => {
  for (const item of [0, 1, 2]) {
    const study = audit({ ...defaults, item });
    for (const row of study.locked) {
      assert(row.worst + 1e-9 >= study.locked[study.robust].worst);
      assert(row.uniform + 1e-9 >= study.locked[study.uniform].uniform);
      assert(row.rows.every((r) => r.regret >= -1e-9 && r.q === row.q));
    }
  }
});
