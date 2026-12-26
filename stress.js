/* Compare weather-specific orders and one order placed without knowing the regime. */
const { defaults, items, weather, plan, binomial } = require("./engine.js");
function audit(state) {
  const cases = Object.keys(weather).map((scenario) => {
    const calc = plan({ ...state, scenario });
    return {
      scenario,
      best: calc.best,
      peak: calc.options[calc.best].value,
      choices: calc.options,
    };
  });
  const locked = cases[0].choices.map(({ q }) => {
    const rows = cases.map((c) => ({
      scenario: c.scenario,
      ...c.choices[q],
      regret: c.peak - c.choices[q].value,
    }));
    return {
      q,
      rows,
      worst: Math.max(...rows.map((r) => r.regret)),
      uniform: rows.reduce((s, r) => s + r.regret, 0) / rows.length,
    };
  });
  const minimum = (k) =>
    locked.reduce((a, b) => (a[k] <= b[k] + 1e-9 ? a : b)).q;
  return {
    scenarios: cases.map(({ scenario, best, peak }) => ({
      scenario,
      best,
      peak,
    })),
    robust: minimum("worst"),
    uniform: minimum("uniform"),
    locked,
  };
}
// Independent marginal calculation. One new unit sells if residual demand exceeds q.
function marginal(s, q) {
  const { price, cost, visits, rate } = items[s.item];
  const [a, b] = visits.map((n) => binomial(n, rate * weather[s.scenario]));
  let probability = 0;
  a.forEach((p, i) => {
    const carry = Math.max(0, s.opening - Math.max(i, s.expiring));
    b.forEach((v, j) => {
      if (j > carry + q) probability += p * v;
    });
  });
  return {
    probability,
    breakEven: (cost + s.disposal) / (price + s.disposal),
    delta: (price + s.disposal) * probability - cost - s.disposal,
  };
}
module.exports = { audit, marginal };
if (require.main === module)
  require("fs").writeFileSync(
    "stress.json",
    JSON.stringify(
      items.map((_, item) => audit({ ...defaults, item })),
      null,
      2,
    ) + "\n",
  );
