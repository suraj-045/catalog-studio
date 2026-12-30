# Catalog Studio

[Download the standalone demo](https://github.com/suraj-045/catalog-studio/releases/latest) · [Sample spreadsheet](public/supplier.csv) · [Example Shopify export](portfolio/shopify-drafts.csv)

Catalog Studio helps a merchant check supplier data before importing products into Shopify. Upload a CSV or Excel file, correct flagged listings, preview each size and download a CSV of ready products.

![Product catalog showing five ready products and four that need review](portfolio/Catalog.png)

## Try the sample in two minutes

Download **Catalog-Studio.html** from the release assets and open it in a desktop browser. The sample and spreadsheet tools work offline. No setup or API key is required.

The fictional Maison Vale collection has 10 supplier rows. Two sizes share one product title, giving 9 products. Four need review.

1. Select **Needs review** and open Aster Table Lamp. Choose **Use template** in the public demo or write a description. Save the edit.
2. Enter **55.00** for Terra Ribbed Vase. Change Onda Coffee Table’s SKU to **FN-802**. This resolves the duplicate on both furniture listings.
3. Open **Store preview** and select Forma Loop Vase. Switching sizes changes the SKU, price and inventory.
4. Select **Catalog → Export Shopify CSV**. The corrected sample produces 9 draft products across 10 variant rows. Export includes all ready products across filters.

Choose **Import file → Restore sample data** to restart. The example export above shows the five ready products before corrections.

| Product review | Store preview | Mobile catalog |
| --- | --- | --- |
| ![Editing a product](portfolio/Review.png) | ![Storefront with six corrected or ready products](portfolio/Store.png) | ![Product list on a phone](portfolio/Mobile.png) |

## How it works

- **Import** — Papa Parse reads CSV files. read-excel-file reads the first XLSX worksheet. Use one row per SKU and keep SKUs as text to preserve leading zeros.
- **Validation** — JavaScript groups size variants by product handle, checks titles and descriptions for consistency, and detects duplicate SKUs across the whole catalog. One invalid size holds the complete listing for review.
- **Persistence** — The browser saves edits in local storage. Another tab with newer edits triggers a reload prompt on save. Import replaces the current catalog after confirmation.
- **Export** — The app creates a [Shopify product CSV](https://help.shopify.com/en/manual/products/import-export/using-csv) for new drafts, USD prices, a single inventory location and one size option. Category maps to Type. Supply hosted image URLs for imports. Sample photos are local preview assets.

The public demo processes files in the browser and uses a local description template. Remote images load from the supplied hosts. The optional local AI endpoint sends title, category and material to OpenAI through LangChain when you request a draft. Publishing to a live Shopify store is a separate merchant step.

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci --legacy-peer-deps
npm run dev
```

For optional AI drafts, set OPENAI_API_KEY in a local .env.local file and restart the development server. Keep this file private. Without a key, the draft action offers the template.

```sh
npm test
npm run build
npm run preview
```

GitHub Actions tests and builds each pull request. Pushes to main also deploy the static build to GitHub Pages with VITE_STATIC_DEMO=true.

## Project context

Independent portfolio project inspired by a [supplier listing brief](https://www.freelancer.in/projects/product-management/shopify-product-listing-upload). The catalog, prices and inventory are fictional. The product imagery was AI-generated. The counts above describe the bundled test fixture.
