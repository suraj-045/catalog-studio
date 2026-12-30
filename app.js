import "./style.css";
import {
  createIcons,
  Layers,
  Package,
  Store,
  Upload,
  Download,
  Search,
  CircleCheck,
  TriangleAlert,
  ChevronRight,
  FileSpreadsheet,
  X,
  Sparkles,
  Image,
  SlidersHorizontal,
} from "lucide";
import {
  convert,
  parse,
  inspect,
  csv,
  fields,
  normalizePrice,
  validImage,
} from "./data";
const icons = () =>
  createIcons({
    icons: {
      Layers,
      Package,
      Store,
      Upload,
      Download,
      Search,
      CircleCheck,
      TriangleAlert,
      ChevronRight,
      FileSpreadsheet,
      X,
      Sparkles,
      Image,
      SlidersHorizontal,
    },
  });
const icon = (name) => '<i data-lucide="' + name + '"></i>';
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const publicDemo = import.meta.env.VITE_STATIC_DEMO === "true";
const storageKey = publicDemo ? "catalog-studio:demo:v1" : "studio1";
const sample = async () => ({
  name: "supplier.csv",
  rows: convert(parse(await (await fetch("./supplier.csv")).text()), true),
});
let saved = localStorage.getItem(storageKey);
let state;
try {
  state = JSON.parse(saved);
  if (
    !Array.isArray(state?.rows) ||
    !state.rows.length ||
    state.rows.some((row) => fields.some((key) => typeof row[key] !== "string"))
  )
    state = null;
} catch {
  state = null;
}
if (!state) {
  state = await sample();
  if (saved)
    alert(
      "Saved catalog could not be read. Showing the sample until you save or import.",
    );
}
let groups,
  ready,
  filter = 0,
  term = "",
  category = "",
  store = false;
const modal = $("dialog");
const money = (p) =>
  p.Price && Number.isFinite(+p.Price) ? "$" + Number(p.Price).toFixed(2) : "—";
function photo(p) {
  if (validImage(p["Image URL"]))
    return (
      '<img referrerpolicy="no-referrer" class="photo" alt="Product" src="' +
      esc(p["Image URL"]) +
      '">'
    );
  const n = p.photo;
  return n == null
    ? '<div class="photo">' + icon("image") + "</div>"
    : '<div class="photo" style="background-image:url(./products.png);background-position:' +
        (n % 3) * 50 +
        "% " +
        Math.floor(n / 3) * 50 +
        '%"></div>';
}
function dialog(title, html) {
  modal.innerHTML =
    '<div class="line"><h2>' +
    title +
    '</h2><button id="close" aria-label="Close">' +
    icon("x") +
    "</button></div>" +
    html;
  $("#close").onclick = () => modal.close();
  icons();
  modal.showModal();
}
function commit(data) {
  try {
    if (saved !== localStorage.getItem(storageKey)) {
      alert(
        "Another tab changed this catalog. Reload before making further edits.",
      );
      return;
    }
    const serialized = JSON.stringify(data);
    localStorage.setItem(storageKey, serialized);
    saved = serialized;
  } catch {
    alert("Browser storage full. Try a smaller batch.");
    return;
  }
  state = data;
  modal.close();
  render();
}
function render() {
  groups = inspect(state.rows);
  ready = groups.filter((g) => !g.errors.length);
  $("header").innerHTML =
    `<nav><strong><b>${icon("layers")}</b>Catalog Studio</strong><button id="catalog" class="${store ? "" : "active"}">${icon("package")}Catalog</button><button id="shop" class="${store ? "active" : ""}">${icon("store")}Store preview</button><span class="brand">IntelliNix</span><b class="avatar">IN</b></nav>`;
  $("#catalog").onclick = () => {
    store = false;
    render();
  };
  $("#shop").onclick = () => {
    store = true;
    render();
  };
  if (store) {
    $("main").innerHTML =
      `<center><small>STOREFRONT PREVIEW</small><h1>Maison Vale</h1>Home collection · ${ready.length} ready products</center><section class="grid">${ready.map((g) => `<article tabindex="0" role="button">${photo(g.p)}<h2>${esc(g.p.Title)}</h2>${money(g.p)}</article>`).join("")}</section>`;
    document.querySelectorAll("article").forEach((el, i) => {
      el.onclick = () => preview(ready[i]);
      el.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          el.click();
        }
      };
    });
    icons();
    return;
  }
  const counts = [groups.length, ready.length, groups.length - ready.length];
  $("main").innerHTML =
    `<div class="line intro"><div><h1>Product catalog</h1><div class="source">${icon("file-spreadsheet")}${esc(state.name)} <span>·</span> ${state.rows.length} supplier rows</div></div><div class="actions"><button id="import">${icon("upload")}Import file</button><button class="primary" id="export">${icon("download")}Export Shopify CSV</button></div></div>
<section class="metrics">${["Total products", "Ready to export", "Needs review"].map((s, i) => `<button data-filter="${i}" class="${filter === i ? "chosen" : ""}"><b>${icon(["package", "circle-check", "triangle-alert"][i])}</b><div>${s}<strong>${counts[i]}</strong></div></button>`).join("")}</section>
<section class="panel"><div class="line tools"><label>${icon("search")}<input id="search" placeholder="Search products or SKU" value="${esc(term)}"></label><label>${icon("sliders-horizontal")}<select aria-label="Category"><option value="">All categories</option>${[...new Set(state.rows.map((p) => p.Category).filter(Boolean))].map((c) => "<option>" + esc(c) + "</option>").join("")}</select></label></div><div class="scroll"><table><thead><tr>${["Product", "SKU", "Category", "Price", "Stock", "Status", ""].map((s) => "<th>" + s + "</th>").join("")}</tr></thead><tbody></tbody></table></div></section>`;
  $("#import").onclick = importFile;
  $("#export").onclick = exportFile;
  if (!state.rows.some((p) => p.Category === category)) category = "";
  $("select").value = category;
  $("select").onchange = (e) => {
    category = e.target.value;
    table();
  };
  $("#search").oninput = (e) => {
    term = e.target.value;
    table();
  };
  document.querySelectorAll("[data-filter]").forEach(
    (el) =>
      (el.onclick = () => {
        filter = +el.dataset.filter;
        render();
      }),
  );
  table();
}
function table() {
  const shown = groups.filter(
    ({ errors, items }) =>
      (!filter || (errors.length ? 2 : 1) === filter) &&
      items.some(
        (p) =>
          (!category || p.Category === category) &&
          (p.Title + " " + p.SKU).toLowerCase().includes(term.toLowerCase()),
      ),
  );
  $("tbody").innerHTML =
    shown
      .map(
        ({ items, p, errors }) =>
          `<tr tabindex="0"><td><div class="product">${photo(p)}${esc(p.Title || "Untitled")}</div></td><td>${items.length > 1 ? items.length + " variants" : esc(p.SKU)}</td><td>${esc(p.Category || "—")}</td><td>${items.length > 1 ? "From " : ""}${money(items.reduce((a, b) => (+a.Price < +b.Price ? a : b)))}</td><td>${errors.includes("Check stock") ? "—" : items.reduce((n, r) => n + Number(r.Stock), 0)}</td><td><span class="tag ${errors.length ? "warn" : ""}">${errors[0] || "Ready"}</span></td><td>${icon("chevron-right")}</td></tr>`,
      )
      .join("") || '<tr><td colspan="7">No matching products</td></tr>';
  document.querySelectorAll("tbody tr").forEach((el, i) => {
    if (shown[i]) {
      el.onclick = () => edit(shown[i]);
      el.onkeydown = (e) => {
        if (e.key === "Enter") el.click();
      };
    }
  });
  icons();
}
function edit(g) {
  dialog(
    "Edit product",
    `<p>${g.errors.join(" · ") || "Ready to export"}</p><form>${g.items.map((p, i) => `<fieldset>${photo(p)}${fields.map((k) => `<label>${k}${k === "Description" ? '<textarea name="Description">' + esc(p[k]) + "</textarea>" : '<input name="' + k + '" value="' + esc(p[k]) + '">'}</label>`).join("")}<button type="button" class="draft">${icon("sparkles")}${publicDemo ? "Use template" : "Draft with AI"}</button></fieldset>`).join("")}<p id="feedback"></p><button class="primary">Save changes</button></form>`,
  );
  const forms = [...modal.querySelectorAll("fieldset")];
  const values = (f) =>
    Object.fromEntries(
      fields.map((k) => [k, f.elements.namedItem(k).value.trim()]),
    );
  function useTemplate(f, feedback) {
    const { Title, Category, Material } = values(f);
    f.elements.namedItem("Description").value = [Title, Category, Material]
      .filter(Boolean)
      .join(" · ");
    feedback.textContent = "Template applied. Review before saving.";
  }
  forms.forEach(
    (f) =>
      (f.querySelector(".draft").onclick = async (e) => {
        const btn = e.currentTarget,
          feedback = $("#feedback");
        btn.disabled = true;
        feedback.textContent = "Drafting…";
        try {
          const { Title, Category, Material, Description } = values(f);
          if (!Title) {
            feedback.textContent = "Enter a title before drafting.";
            return;
          }
          if (publicDemo) {
            if (
              !Description ||
              confirm("Replace this description with a template?")
            )
              useTemplate(f, feedback);
            return;
          }
          const response = await fetch("/draft", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ Title, Category, Material }),
          });
          const copy = await response.text();
          if (values(f).Description !== Description) {
            feedback.textContent =
              "You edited the description while drafting. Your edits were kept.";
            return;
          }
          if (response.status === 503) {
            feedback.textContent = "AI is off. ";
            const fallback = document.createElement("button");
            fallback.type = "button";
            fallback.textContent = "Use local template";
            fallback.onclick = () => useTemplate(f, feedback);
            feedback.append(fallback);
          } else if (
            response.ok &&
            response.headers.get("content-type")?.includes("text/plain")
          ) {
            f.elements.namedItem("Description").value = copy;
            feedback.textContent = "Review the draft before saving.";
          } else
            feedback.textContent = response.ok
              ? "Start the app server to use drafts."
              : copy;
        } catch {
          feedback.textContent = "Could not reach the draft service.";
        } finally {
          btn.disabled = false;
        }
      }),
  );
  $("form").onsubmit = (e) => {
    e.preventDefault();
    commit({
      ...state,
      rows: state.rows.map((p) => {
        const i = g.items.indexOf(p);
        if (i < 0) return p;
        const edited = values(forms[i]);
        edited.Price = normalizePrice(edited.Price);
        return { ...p, ...edited };
      }),
    });
  };
}
function preview({ p, items }) {
  dialog(
    "Store preview",
    `<div id="detail"></div><div class="actions">${items.map((r) => (r.Size ? '<button class="size">' + esc(r.Size) + "</button>" : "")).join("")}</div>`,
  );
  function show(r) {
    modal
      .querySelectorAll(".size")
      .forEach((btn, i) =>
        btn.setAttribute("aria-pressed", String(items[i] === r)),
      );
    $("#detail").innerHTML =
      photo(r) +
      "<h1>" +
      esc(r.Title) +
      "</h1>" +
      money(r) +
      " · " +
      esc(r.Stock) +
      " in stock · " +
      esc(r.SKU) +
      "<p>" +
      esc(r.Description) +
      "</p>";
    icons();
  }
  show(p);
  document
    .querySelectorAll(".size")
    .forEach((el, i) => (el.onclick = () => show(items[i])));
}
function importFile() {
  dialog(
    "Import supplier file",
    `<p>Choose a CSV or XLSX file. Edits are saved in this browser. Image links load from their original hosts. Use one row per SKU and the same title for different sizes. Prices in USD. The first worksheet replaces your current catalog after confirmation.</p><a href="./supplier.csv" download>Download sample CSV</a><p><input type="file" accept=".csv,.xlsx"></p><p id="message"></p><button id="load">Restore sample data</button>`,
  );
  const message = $("#message");
  const input = $("input[type=file]");
  const restore = $("#load");
  function replace(data) {
    if (!modal.open || !message.isConnected) return;
    if (
      confirm(
        "Replace current edits with " +
          data.rows.length +
          " rows from " +
          data.name +
          "?",
      )
    ) {
      term = category = "";
      filter = 0;
      commit(data);
    }
  }
  async function load(file) {
    message.textContent = "Reading file…";
    input.disabled = restore.disabled = true;
    try {
      const demo = await sample();
      if (!file) {
        replace(demo);
        return;
      }
      if (!/\.(xlsx|csv)$/i.test(file.name))
        throw Error(
          "Choose a CSV or XLSX file. Edits are saved in this browser. Image links load from their original hosts.",
        );
      const rows = /\.xlsx$/i.test(file.name)
        ? await (await import("read-excel-file")).default(file)
        : parse(await file.text());
      const products = convert(rows);
      for (const product of products) {
        const match = demo.rows.find(
          (p) =>
            p.SKU === product.SKU &&
            p.Title === product.Title &&
            p.Size === product.Size,
        );
        if (match) product.photo = match.photo;
      }
      replace({ name: file.name, rows: products });
      message.textContent = "";
    } catch (err) {
      message.textContent = err.message;
    } finally {
      input.value = "";
      input.disabled = restore.disabled = false;
    }
  }
  restore.onclick = () => load();
  input.onchange = () => {
    if (input.files.length) load(input.files[0]);
  };
}
function exportFile() {
  const missing = ready.filter(
    (g) => !g.items.some((p) => p["Image URL"]),
  ).length;
  dialog(
    "Export Shopify CSV",
    `<p>${ready.length} products will be exported as drafts for a single inventory location. ${groups.length - ready.length} products need review and will be skipped.</p><p>${missing} ready products lack a public image URL. Local sample photos appear only in the preview.</p><button id="download" class="primary" ${ready.length ? "" : "disabled"}>Download CSV</button>`,
  );
  $("#download").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv(ready)], { type: "text/csv" }));
    a.download = "shopify-drafts.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    modal.close();
  };
}
render();
