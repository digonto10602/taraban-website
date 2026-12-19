# Claude Code prompt: real product photos with ComfyUI

Run Claude Code on **Fable 5.2 at high effort** (`claude --model claude-fable-5-2`, then `/model` or
`/effort high`), then paste everything below the line inside `~/Projects/taraban-website/`.

---

Work at high effort. Use my local ComfyUI to generate photorealistic product photos for every product in this
Taraban Farms shop, and save them where the site already looks for them.

## 1. Find my ComfyUI
- Check that ComfyUI is running (try http://127.0.0.1:8188/system_stats; if not, look for my ComfyUI
  install folder, start it, and ask me if you can't find it).
- List my checkpoints with `GET /object_info/CheckpointLoaderSimple` (and `UNETLoader` for Flux).
  Prefer, in order: a Flux.1 dev/schnell model, then a photoreal SDXL model (Juggernaut XL,
  RealVisXL, or SDXL base + refiner). Tell me which one you picked.
- Build an API-format workflow (text-to-image, 1216×912 or nearest 4:3 size, ~28 steps for SDXL /
  20–28 for Flux dev, CFG ~5 for SDXL / guidance ~3.5 for Flux) and queue jobs with `POST /prompt`,
  poll `/history/{prompt_id}`, download from `/view`. Write this as a reusable script
  `scripts/gen_photos.py` that reads the product list below, so I can re-run single products.
- Generate 3 candidates per product with different seeds, pick the best one yourself (look at them),
  and keep the rejected ones in `assets/products/_candidates/` (gitignored).

## 1b. Make them lifelike: they must look like real Black Bengal goat meat
The goal is that a Bangladeshi customer can't tell these from real photos of Black Bengal mutton.
- **Get references first.** Search the web for real photos of Black Bengal goat meat / "খাসির মাংস"
  from Bangladeshi meat shops and online grocers (e.g. Chaldal, Shwapno, local farm pages). Study the
  colour, piece size, bone shape, fat and surface sheen. Save a few to `assets/products/_refs/`
  (gitignored, for reference only; never publish them or copy them into the site).
- If my ComfyUI has IP-Adapter, a ControlNet or a style/reference node, use the references for
  colour and texture guidance; otherwise rely on the prompts.
- Realism settings: use the best photoreal model I have; generate at full model resolution, then run a
  light **upscale + detail pass** (img2img at denoise ~0.25–0.35, or an upscale model such as 4x-UltraSharp
  if installed), then downscale to the final size.
- Realism details to get right: moist (not wet or bloody) surface, natural light reflections on the
  cling film, slightly uneven hand-cut pieces, real bone texture with marrow, the tray's foam texture,
  true colour (brick red, not pink, not purple), small pieces because the goat is small.
- **Judge every photo like a customer**: open each candidate, reject anything with AI artefacts
  (melted bones, repeated pieces, odd film, plastic look, beef-like marbling, impossible anatomy) and
  regenerate. Keep going until every product passes. Compare against the references side by side.

## 2. Output rules (important)
- Save the chosen image as **`assets/products/<product id>.jpg`**, 4:3, about 1200×900, JPEG quality 85,
  under ~250 KB. The site automatically shows `assets/products/<id>.jpg` instead of the drawn art
  when the file exists. Ids are the `id` fields in `data.js`; the custom-box image is `b-custom.jpg`.
- **No text, no logo, no labels in the image.** The site lays its own label sticker (with the
  Taraban Farms logo, name, weight and price) over the **bottom-right** of each tray photo and over
  the **lower middle** of bottles/jars/pouches. Leave that area plain (empty film / plain label area).
- Same look across all photos: shot from above at a slight angle (about 30°), soft even studio light,
  plain warm off-white background (#faf6e8), gentle shadow, nothing else in frame.

## 3. Style prompts
Base positive (append to every product prompt):
`commercial supermarket product photo, photorealistic, high detail, sharp focus, soft diffused studio
lighting, clean warm off-white seamless background, subtle soft shadow, 4:3, centered`

Base negative (SDXL): `text, letters, words, logo, watermark, label text, barcode, price tag, hands,
people, cartoon, illustration, CGI, plastic look, blurry, oversaturated, cooked meat, blood pool,
beef marbling, pork, deformed`

**Meat trays** — all mutton is **Black Bengal goat meat**: small-framed native Bangladeshi goat, so
pieces are small; **deep brick-red, lean, fine-grained muscle; thin creamy-white fat; small pale
bones**; fresh, moist but not bloody. Not beef (no heavy marbling). Packaging: **black foam supermarket
tray, wrapped in clear glossy cling film with light reflections**, small white absorbent pad under the meat.

| id | prompt |
|---|---|
| m-curry-1 | 1 kg of raw goat mutton curry cut, about 14 small bone-in pieces from shoulder, ribs and leg, piled in a black foam tray under cling film |
| m-curry-05 | 500 g of raw goat mutton curry cut, about 7 small bone-in pieces in a smaller black foam tray under cling film |
| m-raan | one whole raw goat hind leg (raan), about 1.5 kg, trimmed, thin white fat cap, bone end exposed, in a long black foam tray under cling film |
| m-chaap | 5 raw goat rib chops (frenched rib bones), small and lean, arranged in a row in a black foam tray under cling film |
| m-boneless | raw boneless goat meat cubes, even 3 cm cubes, lean deep red, in a black foam tray under cling film |
| m-keema | raw minced goat meat (keema), fine mince pressed in a neat mound, deep red with tiny white flecks, black foam tray under cling film |
| m-nalli | raw goat shank (nalli) cross-cut pieces, each with a round marrow bone in the centre, black foam tray under cling film |
| m-kolija | fresh raw goat liver, two smooth glossy dark maroon lobes, black foam tray under cling film |
| m-paya | four cleaned raw goat trotters (paya), pale skin, small dark hooves, side by side in a black foam tray under cling film |
| m-mogoj | two fresh raw goat brains, pale pink, on crushed ice in a small black foam tray under cling film |
| m-bhuri | cleaned raw goat tripe (bhuri), pale cream honeycomb texture, cut in pieces, black foam tray under cling film |

**Oils, pantry and bundles** — plain unbranded packaging with an empty blank cream label area.

| id | prompt |
|---|---|
| o-mustard-1 | 1 litre clear glass bottle of golden-yellow cold-pressed mustard oil, dark green cap, blank cream label |
| o-mustard-05 | 500 ml clear glass bottle of golden-yellow cold-pressed mustard oil, dark green cap, blank cream label |
| o-coconut | 500 ml clear glass jar of virgin coconut oil, partly solid white, dark green lid, blank cream label |
| o-sesame | 500 ml clear glass bottle of light amber sesame oil, dark green cap, blank cream label |
| o-blackseed | 250 ml amber glass dropper bottle of black seed (kalonji) oil, a few black nigella seeds beside it |
| g-honey | 500 g glass jar of raw dark amber honey, dark green lid, wooden honey dipper beside it |
| g-ghee | 400 g glass jar of golden granular cow ghee, dark green lid |
| g-gur | round cakes of dark brown date palm jaggery (patali gur) in a clear glass jar, a few cakes beside it |
| g-rice | 2 kg natural jute-and-cloth bag of small-grain aromatic white rice (chinigura), top open showing grains |
| g-redrice | 5 kg jute sack of unpolished red brown rice, top open showing grains |
| g-dal | 1 kg kraft paper stand-up pouch with a clear window showing orange red lentils, a small pile of lentils beside it |
| g-turmeric | 200 g kraft paper stand-up pouch, a small wooden bowl of bright turmeric powder beside it |
| g-masala | 100 g kraft paper pouch, a small bowl of dark red-brown mutton curry spice blend and whole spices beside it |
| b-family | open kraft cardboard gift box tied with a dark green ribbon, holding a black tray of raw goat curry cut, a tray of keema, a glass bottle of mustard oil and a spice pouch |
| b-biryani | open kraft box with a dark green ribbon: black tray of raw goat curry cut, cloth bag of aromatic rice, jar of ghee, spice pouch |
| b-feast | open kraft box with a dark green ribbon: whole raw goat leg, raw goat rib chops and shank pieces on black trays, spice pouch |
| b-health | open kraft box with a dark green ribbon: honey jar, black seed oil bottle, red rice bag, lentil pouch, turmeric pouch |
| b-custom | empty open kraft cardboard box with a dark green ribbon and some green bamboo leaves, ready to be filled |

## 4. Check and finish
- Run `./scripts/serve.sh`, open http://localhost:8080 and check every page: each card should show the
  photo with the label sticker sitting on a plain area. If a sticker covers the meat badly, regenerate
  that product with the subject shifted up-left.
- Look again at each meat photo: if it looks like beef (heavy marbling, big pieces), regenerate it.
- Commit the 30 images, then run `./scripts/publish.sh` to update https://taraban-website.github.io/.
- Show me a contact sheet (one image grid) of all chosen photos when you're done.
