import Papa from "papaparse";
export const fields = [
  "Title",
  "SKU",
  "Category",
  "Price",
  "Stock",
  "Description",
  "Material",
  "Size",
  "Image URL",
];
const aliases = [
  "title|product name|name|product title",
  "sku|variant sku|item code",
  "category|type|product type",
  "price|variant price|unit price",
  "stock|qty|quantity|inventory quantity",
  "description|details",
  "material",
  "size",
  "image url|image src|product image url",
];
export function parse(text) {
  const { data, errors } = Papa.parse(text, { skipEmptyLines: "greedy" });
  if (errors.length) throw Error(errors[0].message);
  return data;
}
export function convert([header, ...rows], sample = false) {
  if (!header?.length || !rows.length)
    throw Error("The spreadsheet has no product rows.");
  const names = header.map((h) =>
    String(h ?? "")
      .trim()
      .toLowerCase(),
  );
  for (const list of aliases) {
    const matches = names.filter((name) => list.split("|").includes(name));
    if (matches.length > 1)
      throw Error(
        "Ambiguous columns: " + matches.join(", ") + ". Keep only one.",
      );
  }
  const indexes = aliases.map((names) =>
    header.findIndex((h) =>
      names.split("|").includes(String(h).toLowerCase().trim()),
    ),
  );
  if (!rows.length || indexes[0] < 0 || indexes[1] < 0)
    throw Error("Include Product name and SKU columns and at least one item.");
  if (rows.some((row) => row.length > header.length))
    throw Error("A row has extra columns. Check the file delimiter.");
  return rows.map((row, i) => {
    const item = Object.fromEntries(
      fields.map((key, j) => [key, String(row[indexes[j]] ?? "").trim()]),
    );
    item.Price = normalizePrice(item.Price);
    if (sample) item.photo = Math.max(0, i - 1);
    return item;
  });
}
export function normalizePrice(input) {
  const price = input.trim();
  if (!/^(USD\s*)?\$?\s*(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/i.test(price))
    return price;
  const [whole, part = ""] = price.replace(/USD|[$,\s]/gi, "").split(".");
  return whole.replace(/^0+(?=\d)/, "") + "." + part.padEnd(2, "0");
}
export function validImage(value) {
  if (!/^https?:\/\//i.test(value) || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return !url.username && !url.password && url.pathname !== "/";
  } catch {
    return false;
  }
}
const handle = (p) =>
  p.Title.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export function inspect(rows) {
  const groups = new Map(),
    seen = new Set(),
    duplicate = new Set();
  for (const p of rows) {
    let sku = p.SKU.toLowerCase();
    if (seen.has(sku)) duplicate.add(sku);
    seen.add(sku);
    const key = handle(p) || Symbol();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }
  return Array.from(groups, ([key, items]) => {
    const slug = typeof key === "string" ? key : "";
    const errors = new Set();
    const sizes = new Set();
    for (const p of items) {
      for (const key of ["Title", "SKU", "Category", "Description"])
        if (!p[key]) errors.add("Missing " + key.toLowerCase());
      if (!slug || p.Title !== items[0].Title)
        errors.add("Check product title");
      if (duplicate.has(p.SKU.toLowerCase())) errors.add("Duplicate SKU");
      if (
        !/^\d+(\.\d{1,2})?$/.test(p.Price) ||
        Number(p.Price) > Number.MAX_SAFE_INTEGER / 100
      )
        errors.add("Check price");
      if (!/^\d+$/.test(p.Stock) || !Number.isSafeInteger(Number(p.Stock)))
        errors.add("Check stock");
      if (items.length > 1 && (!p.Size || sizes.has(p.Size.toLowerCase())))
        errors.add("Unique sizes required");
      sizes.add(p.Size.toLowerCase());
      if (p["Image URL"] && !validImage(p["Image URL"]))
        errors.add("Check image URL");
      for (const key of ["Category", "Description"])
        if (p[key] !== items[0][key])
          errors.add("Different " + key.toLowerCase() + " across sizes");
    }
    return { slug, items, errors: [...errors], p: items[0] };
  });
}
export function csv(groups) {
  return Papa.unparse(
    [
      [
        "Title",
        "URL handle",
        "Description",
        "Type",
        "Status",
        "Published on online store",
        "SKU",
        "Option1 name",
        "Option1 value",
        "Price",
        "Inventory tracker",
        "Inventory quantity",
        "Continue selling when out of stock",
        "Fulfillment service",
        "Product image URL",
        "Image position",
        "Variant image URL",
      ],
      ...groups.flatMap(({ items, slug }) => {
        const images = [
          ...new Set(items.map((p) => p["Image URL"]).filter(Boolean)),
        ];
        return items.map((p, i) => [
          i ? "" : p.Title,
          slug,
          i ? "" : p.Description,
          i ? "" : p.Category,
          i ? "" : "draft",
          i ? "" : "false",
          p.SKU,
          p.Size ? "Size" : "Title",
          p.Size || "Default Title",
          p.Price,
          "shopify",
          p.Stock,
          "deny",
          "manual",
          images[i] || "",
          images[i] ? i + 1 : "",
          p.Size ? p["Image URL"] : "",
        ]);
      }),
    ],
    { escapeFormulae: true, newline: "\n" },
  );
}
