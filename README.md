# Taraban Farms — online shop (v1)

Black Bengal goat mutton, cold-pressed oils and organic food. Free delivery, cash on delivery, BDT bill with VAT.

- Run locally: `./scripts/serve.sh` → http://localhost:8080
- Publish to GitHub Pages: `./scripts/publish.sh` → https://taraban-website.github.io/
- Edit products / prices / VAT / phone number / delivery areas and time slots: `data.js`
- Also in `data.js`: order cut-off hour (`orderCutoffHour`), delivery days and time windows, the home page
  quick-add list (`staples`) and the "goes well with" pairings (`goesWith`)
- Product photos are generated pictures, so the site prints "Illustrative photo" / "ছবি প্রতীকী" under each one.
  When real photos replace them, set `photosIllustrative: false` in `data.js` (or add `realPhoto: true` to a
  single product)
- Orders reach the shop as a WhatsApp message, so set the real number in `SHOP.phone` before going live
- Edit interface text (English and বাংলা): `i18n.js`
- Research and bKash plan: `RESEARCH.md`
- Instructions for Claude Code: `CLAUDE.md`, prompt in `PROMPT.md`
- Real product photos with ComfyUI: `COMFYUI_PROMPT.md` (images go in `assets/products/<id>.jpg`)

## Photo credits
- The two curry-cut pack photos (`assets/products/m-curry-1.jpg`, `m-curry-05.jpg`) use the meat from
  "Goat Meat 5983.JPG" by Biswarup Ganguly, licensed CC BY-SA 3.0:
  https://commons.wikimedia.org/wiki/File:Goat_Meat_5983.JPG
- Changes: the meat was cropped and reshaped to sit in a computer-generated tray, with a shadow and a
  cling-film shine added.
- Because of that licence, these two edited images are shared under CC BY-SA 3.0 as well:
  https://creativecommons.org/licenses/by-sa/3.0/
- The credit shown on the two product pages comes from `photoCredit` on those products in `data.js`.
  Remove it only when the photo is replaced by one of your own.
