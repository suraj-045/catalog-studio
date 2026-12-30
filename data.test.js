import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse, convert, inspect, csv, normalizePrice } from "./data.js";

const sample = () =>
  convert(parse(readFileSync("public/supplier.csv", "utf8")));
test("Supplier issues clear without losing sizes or inventory", () => {
  const rows = sample();
  assert.equal(inspect(rows).filter((g) => g.errors.length).length, 4);
  rows[2].Description = "Linen shade";
  rows[5].Price = "55";
  rows[9].SKU = "FN-802";
  const groups = inspect(rows);
  assert.equal(groups.length, 9);
  assert.ok(groups.every((g) => !g.errors.length));
  const [header, ...lines] = parse(csv(groups));
  assert.equal(lines.length, 10);
  assert.equal(lines[0][1], lines[1][1]);
  assert.deepEqual(
    lines.slice(0, 2).map((r) => r[header.indexOf("Inventory quantity")]),
    ["24", "12"],
  );
});
test("Bad supplier files cannot replace the catalog", () => {
  for (const text of [
    "",
    "Name,Price\nLamp,2",
    "Name,SKU,SKU\nLamp,1,2",
    "Name,SKU\nLamp,1,2",
  ])
    assert.throws(() => convert(parse(text)));
});
test("Missing stock, invalid links, duplicate sizes and prices are flagged", () => {
  const [a, b] = sample();
  a.Stock = "";
  b["Image URL"] = "https://broken host/image";
  b.Size = a.Size;
  a.Price = "12,34";
  const errors = inspect([a, b])[0].errors;
  for (const issue of [
    "Check stock",
    "Check image URL",
    "Unique sizes required",
    "Check price",
  ])
    assert.ok(errors.includes(issue));
  assert.equal(normalizePrice("USD $1,240.5"), "1240.50");
});
test("Blank titles remain separate and recoverable", () => {
  const rows = sample().slice(0, 2);
  rows.forEach((p) => (p.Title = ""));
  assert.equal(inspect(rows).length, 2);
});
