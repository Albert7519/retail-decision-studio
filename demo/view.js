let state = { ...Retail.defaults },
  result = null,
  locked = null;
const money = (x) => (x < 0 ? "−" : "") + "¥" + Math.abs(x).toFixed(1);
const controls = document.querySelectorAll(
  ".lab .experiment-box:first-of-type :is(input,button,select)",
);
function chart(q) {
  const options = result.options;
  const lo = Math.floor(Math.min(0, ...options.map((p) => p.value)) / 100) * 100;
  const hi = Math.ceil(Math.max(100, ...options.map((p) => p.value)) / 100) * 100;
  const x = (i) => 66 + (501 * i) / Retail.capacity;
  const y = (v) => 19 + ((hi - v) * 172) / (hi - lo);
  const label = (x, y, v, anchor = "middle") =>
    `<text x="${x}" y="${y}" fill="#bdcfc4" text-anchor="${anchor}" font-size="17">${v}</text>`;
  let pic = "";
  for (const v of new Set([hi, 0, lo])) {
    pic +=
      label(53, y(v) + 5, v, "end") +
      `<path d="M66 ${y(v)}H570" stroke="#405748" stroke-dasharray="4 4"/>`;
  }
  for (const i of [0, 9, 18, 27, 36, 45, 54]) pic += label(x(i), 224, i);
  const points = options.map((p) => x(p.q) + "," + y(p.value)).join(" ");
  pic += `<polygon points="66,191 ${points} 567,191" fill="#233d2e" opacity=".6"/>
    <polyline points="${points}" stroke="#a8eac0" fill="none" stroke-width="3"/>
    <circle cx="${x(result.best)}" cy="${y(options[result.best].value)}" r="9" stroke="#acf0c5" stroke-width="3" fill="#18211d"/>
    <path d="M${x(q)} 192V${y(options[q].value)}" stroke="#efba8e" stroke-dasharray="4 4" stroke-width="2"/>
    <path d="M${x(q)} ${y(options[q].value) - 6}l6 6-6 6-6-6Z" fill="#efba8e"/>`;
  $("curve").innerHTML = pic;
  $("curve").setAttribute(
    "aria-label",
    "Expected contribution peaks at " + result.best + " units. Current order " + q + " units.",
  );
}
function order() {
  const q = +$("order").value,
    r = result.options[q];
  chart(q);
  write("qty", q);
  write("best", "Use best order · " + result.best);
  write("value", money(r.value));
  write("waste", fmt(r.waste, 1));
  write("missed", fmt(r.missed, 1));
  const [a, b] = result.demand;
  const gap = Math.max(0, result.options[result.best].value - r.value);
  write(
    "opportunity",
    `Expected demand is ${fmt(a, 1)} units before delivery and ${fmt(b, 1)} after. ${q === result.best ? "Your order maximises expected contribution." : "The best order would add " + money(gap) + " in expected contribution."}`,
  );
}
function forecast() {
  state.item = +$("product").value;
  state.opening = +$("opening").value;
  $("expiring").max = String(state.opening);
  state.expiring = Math.min(state.opening, +$("expiring").value);
  $("expiring").value = state.expiring;
  state.disposal = +$("disposal").value;
  const item = Retail.items[state.item];
  write("pricing", "Sell " + money(item.price) + " · Buy " + money(item.cost));
  write("stock", state.opening);
  write("old", state.expiring);
  write("fee", money(state.disposal));
  result = Retail.plan(state);
  pressed("traffic", state.scenario);
  order();
}
function reconcile() {
  const a = +$("early").value,
    b = +$("late").value;
  const { s, q } = locked,
    r = Retail.close(s, q, a, b);
  write("a", a);
  write("b", b);
  write("actual", money(r.value));
  write("lost", r.waste);
  write("miss", r.missed);
  const total = s.opening + q,
    pct = total ? (100 * r.sold) / total : 0;
  $("balance").innerHTML = total
    ? `<i style="width:${pct}%"></i><i style="width:${100 - pct}%"></i>`
    : "";
  write("receipt", `${s.opening} opening + ${q} delivered = ${r.sold} sold + ${r.waste} wasted`);
  write(
    "reconcile",
    `${r.expired} expired at 18:00 and ${r.waste - r.expired} remained at close. ${Math.max(0, a - s.opening)} units of demand went unfilled before the delivery arrived.`,
  );
}
$("best").onclick = () => {
  $("order").value = String(result.best);
  order();
};
$("confirm").onclick = () => {
  locked = { s: { ...state }, q: +$("order").value };
  controls.forEach((c) => (c.disabled = true));
  $("early").value = Math.round(result.demand[0]);
  $("late").value = Math.round(result.demand[1]);
  $("review").hidden = false;
  reconcile();
  $("close-title").focus();
  $("review").scrollIntoView({ block: "center" });
};
$("again").onclick = () => {
  locked = null;
  controls.forEach((c) => (c.disabled = false));
  $("review").hidden = true;
  $("order").focus();
  $("curve").scrollIntoView({ block: "center" });
};
$("traffic").onclick = (e) => {
  if (e.target.matches("button")) {
    state.scenario = e.target.value;
    forecast();
  }
};
for (const id of ["product", "opening", "expiring", "disposal"]) $(id).oninput = forecast;
$("order").oninput = order;
$("early").oninput = $("late").oninput = reconcile;
forecast();
