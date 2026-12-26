/* Two selling windows. Whole units and CNY. Opening inventory is a sunk cost. */
const Retail = (() => {
  const items = [
    { name: "Rice bowl", price: 26, cost: 15, visits: [32, 24], rate: 0.52 },
    { name: "Garden salad", price: 32, cost: 19, visits: [28, 20], rate: 0.44 },
    { name: "Onigiri pair", price: 9, cost: 4.5, visits: [21, 30], rate: 0.48 },
  ];
  const weather = { Rain: 0.75, Normal: 1, Busy: 1.25 };
  const defaults = { item: 0, scenario: "Normal", opening: 12, expiring: 6, disposal: 2 };
  const capacity = 54;
  function integer(x, max = 1000) {
    if (!Number.isInteger(x) || x < 0 || x > max) throw new RangeError("Invalid unit count");
  }
  function validate(s) {
    integer(s.item, items.length - 1);
    integer(s.opening, 24);
    integer(s.expiring, s.opening);
    if (
      !Object.hasOwn(weather, s.scenario) ||
      !Number.isFinite(s.disposal) ||
      s.disposal < 0 ||
      s.disposal > 10
    )
      throw new RangeError("Unknown scenario or disposal fee");
  }
  function binomial(n, p) {
    integer(n);
    if (!(p >= 0 && p <= 1)) throw new RangeError("Invalid conversion rate");
    const pmf = [1];
    for (let i = 1; i <= n; i++) {
      pmf.push(0);
      for (let k = i; k >= 0; k--) pmf[k] = pmf[k] * (1 - p) + (pmf[k - 1] || 0) * p;
    }
    return pmf;
  }
  function evaluate(s, q, early, late) {
    const { price, cost } = items[s.item];
    const first = Math.min(early, s.opening);
    const expired = Math.max(0, s.expiring - first);
    const available = s.opening - first - expired + q;
    const second = Math.min(available, late);
    const sold = first + second;
    const waste = expired + available - second;
    return {
      sold,
      waste,
      expired,
      missed: early + late - sold,
      value: sold * price - q * cost - waste * s.disposal,
    };
  }
  function close(s, q, early, late) {
    validate(s);
    integer(q, capacity);
    integer(early);
    integer(late);
    return evaluate(s, q, early, late);
  }
  function plan(s) {
    validate(s);
    const { visits, rate } = items[s.item];
    const p = weather[s.scenario] * rate;
    const [first, second] = visits.map((n) => binomial(n, p));
    const options = [];
    let best = 0;
    for (let q = 0; q <= capacity; q++) {
      const row = { q, sold: 0, waste: 0, missed: 0, value: 0, expired: 0 };
      for (let i = 0; i < first.length; i++) {
        for (let j = 0; j < second.length; j++) {
          const weight = first[i] * second[j];
          const r = evaluate(s, q, i, j);
          row.sold += weight * r.sold;
          row.waste += weight * r.waste;
          row.expired += weight * r.expired;
          row.missed += weight * r.missed;
          row.value += weight * r.value;
        }
      }
      options.push(row);
      if (row.value > options[best].value + 1e-9) best = q;
    }
    return { best, options, demand: visits.map((n) => n * p) };
  }
  return { items, defaults, capacity, weather, binomial, close, plan };
})();
if (typeof module !== "undefined") module.exports = Retail;
