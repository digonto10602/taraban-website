# Paste this into Claude Code (inside ~/Projects/taraban-website)

## Step 0: use Fable 5.2 at high effort
Start Claude Code in this folder with:

    claude --model claude-fable-5-2

(This folder's `.claude/settings.json` also sets `claude-fable-5-2` as the model.) Then type
`/model` to confirm it shows Fable 5.2 and set the effort to **high**, or type `/effort high` if your
version has it. Then paste the prompt below.

---

Work at high effort. Unzip taraban-website-v1.zip in this folder if it is not unzipped yet, then read
CLAUDE.md and do every task in it.

1. Run the site locally on http://localhost:8080 and click through the whole order flow.

2. Make the site as customer-friendly as possible. This is a Bangladeshi grocery shop, and many
   customers will be on phones, so judge every change by "would my mother find this easy?":
   - Mobile first: check it at 360px and 390px wide. Add a sticky bottom bar on phones with Home,
     Shop, Build a box and Cart (with item count and total), and big tap targets (44px+).
   - Add an English / বাংলা language toggle for all labels, buttons and checkout text (remember the choice).
   - Product cards: clear price per pack and per kg, "serves 3–4 people" style hints for meat packs,
     and quantity steppers that never lose the cart.
   - A mini-cart drawer that slides in when something is added, so people don't leave the page.
   - Checkout in as few fields as possible, with clear inline errors, the BDT total always visible,
     and a big "Cash on delivery — pay when it arrives" reassurance. Keep bKash as "coming soon".
   - Trust: delivery areas and times, halal and freshness promise, a WhatsApp/phone contact button
     (use the phone number in data.js), and a short "how it works" (order → we cut fresh → delivered).
   - Accessibility: readable contrast, alt text, keyboard focus, no tiny text.
   - Keep the look: logo colours (green #1e4d2b, leaf #7cac49, gold #a9792b, cream #faf6e8),
     minimalist green bamboo art, supermarket-pack product cards with the logo label sticker.
   - Keep it a plain static site that works on GitHub Pages (no build step), and keep data.js as
     the one place for products, prices and VAT.
   Test the whole flow again on desktop and phone sizes after your changes.

3. Generate lifelike product photos with my ComfyUI by following COMFYUI_PROMPT.md.

4. Run ./scripts/publish.sh to push it to the GitHub organization `taraban-website`
   (repo `taraban-website.github.io`), enable GitHub Pages, and push a public backup to my own
   account. If the organization doesn't exist yet, tell me to create it and wait.

When it's live, give me the local link and the public link https://taraban-website.github.io/,
plus phone and desktop screenshots.
