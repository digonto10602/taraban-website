# Taraban Farms website — instructions for Claude Code

You are working in `~/Projects/taraban-website/`. This folder holds **version 1** of the
Taraban Farms online shop, already built and tested. Your job is to unpack it (if needed),
run it locally, check it, put it on GitHub, and publish it with GitHub Pages.

## What this site is
A Walmart-meat-aisle-style shop for **Taraban Farms** (তারাবান ফার্মস), Bangladesh:
- Sells only **Black Bengal goat mutton** and **naturally made products** (cold-pressed oils,
  honey, ghee, gur, rice, dal, spices).
- Products are shown as **supermarket packs**: black foam trays (meat) / bottles / jars / pouches
  with a **label sticker carrying the Taraban Farms logo**, name (English + Bangla), weight, price.
- **Cart**, **ready bundles**, and a **Build-a-box** bundle builder (3+ items 5% off, 5+ items 8% off).
- **BDT bill**: items, bundle savings, subtotal, **VAT (5%, configurable)**, **free delivery**, total.
- **Cash on delivery** only. **bKash** shows as "coming soon" (see `RESEARCH.md` for the plan).
- **Mutton price tracker** page with today's Dhaka market price and sources.
- Colours come from the logo: deep green `#1e4d2b`, leaf `#7cac49`, gold `#a9792b`, cream `#faf6e8`.
  Minimalist green bamboo art in the hero and footer.

## Stack
Plain static site, no build step: `index.html`, `styles.css`, `data.js` (products, prices, VAT,
phone number, delivery areas and time slots, market price), `i18n.js` (all interface text in English
and Bangla), `art.js` (SVG package art), `app.js` (hash-router SPA, cart in localStorage),
`assets/logo.png` (logo with "Safe Food Movement" removed). Works on GitHub Pages as is.

## Your tasks, in order
1. If `taraban-website-v1.zip` is here and `index.html` is not, run `unzip -o taraban-website-v1.zip`.
2. Run `./scripts/serve.sh` (serves on http://localhost:8080) and open it in the browser.
   Click through: home → add a mutton pack → Build a box (add 3 items) → cart → checkout with
   a test name, phone `01712345678`, area, address → confirm the invoice shows VAT and FREE delivery.
3. Publish: run `./scripts/publish.sh`. It
   - checks `gh auth status` (if not logged in, run `gh auth login` with the user),
   - needs the GitHub organization **`taraban-website`**. GitHub has no API to create an org, so if
     it does not exist, ask the user to create it (free plan) at
     https://github.com/account/organizations/new?plan=free with the name `taraban-website`, then re-run,
   - creates the public repo **`taraban-website/taraban-website.github.io`** and pushes `main`,
   - enables GitHub Pages from `main` / root, so the site is at **https://taraban-website.github.io/**,
   - also pushes a public backup to the user's own account (`<login>/taraban-website`).
4. Wait ~1 minute, open https://taraban-website.github.io/ and confirm it loads. Give the user both links.

## Editing later
- Prices, products, VAT rate, market price, shop phone / WhatsApp number (`SHOP.phone`), delivery
  areas and time slots: `data.js` only. Every product has `bn` / `descBn` (Bangla) and meat packs
  have `serves`. While `SHOP.phone` still contains an `X`, the WhatsApp / Call buttons lead to the
  contact section instead of a real link.
- Button labels, headings, checkout and error text (English + Bangla): `i18n.js` only.
- New package art kinds: add a function in `art.js` `draw` and set `art:` on the product.
- bKash: follow the plan in `RESEARCH.md` (needs a small server for the secret keys; do not put
  bKash credentials in this static site).

## Product photos
Drawn SVG art is the fallback. If `assets/products/<product id>.jpg` exists, the site shows that photo
instead (label sticker stays on top). To make real photos with the user's ComfyUI, follow `COMFYUI_PROMPT.md`.
