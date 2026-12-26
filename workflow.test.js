// Drive the bundled UI handlers with a tiny, offline model of the form.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function desk() {
  const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  const fields = new Map();
  for (const [tag, id] of html.matchAll(/<[^>]+\s+id="([\w-]+)"[^>]*>/g)) {
    fields.set(id, {
      value: tag.match(/value="([^"]+)"/)?.[1] || "0",
      hidden: tag.includes(" hidden"),
      querySelectorAll: () => [],
      setAttribute() {},
      scrollIntoView() {},
      focus() {},
    });
  }
  const get = (id) => fields.get(id);
  const document = {
    getElementById: get,
    querySelectorAll: () => [get("order"), get("confirm")],
  };
  vm.runInNewContext(
    html.split("<script>")[1].split("</script>")[0],
    { document },
    { timeout: 3000 },
  );
  return get;
}

test("a rain recommendation survives confirmation, demand changes and reopening", () => {
  const get = desk();
  get("traffic").onclick({ target: { matches: () => true, value: "Rain" } });
  assert.equal(get("best").textContent, "Use best order · 8");
  get("best").onclick();
  assert.equal(Number(get("order").value), 8);
  assert.equal(get("value").textContent, "¥375.7");
  get("confirm").onclick();
  assert.equal(get("order").disabled, true);
  assert.equal(get("review").hidden, false);
  get("early").value = 18;
  get("late").value = 5;
  get("late").oninput();
  assert.equal(get("receipt").textContent, "12 opening + 8 delivered = 17 sold + 3 wasted");
  assert.equal(get("miss").textContent, 6);
  assert.equal(get("actual").textContent, "¥316.0");
  get("again").onclick();
  assert.equal(get("order").disabled, false);
  assert.equal(get("review").hidden, true);
});

test("moving the slider preserves the manager's override", () => {
  const get = desk();
  get("opening").value = 2;
  get("opening").oninput();
  assert.equal(Number(get("expiring").value), 2);
  get("order").value = 9;
  get("order").oninput();
  get("confirm").onclick();
  assert.match(get("receipt").textContent, /2 opening \+ 9 delivered/);
});
