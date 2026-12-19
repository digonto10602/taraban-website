/* Taraban Farms storefront — vanilla JS single-page app (hash routing).
 * Products, prices, VAT, phone and delivery settings come from data.js.
 * All interface text (English + Bangla) comes from i18n.js. */
(function () {
  "use strict";
  const S = window.SHOP, P = window.PRODUCTS, C = window.CATEGORIES, M = window.MARKET, I = window.I18N;
  const byId = Object.fromEntries(P.map((p) => [p.id, p]));
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const app = $("#app");
  const LOGO = "assets/logo.png";
  const MAX_QTY = 99;

  // ---------- storage ----------
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn("Could not save " + k, e); } };

  // ---------- language ----------
  let lang = load("tf_lang", null);
  if (!I[lang]) lang = /^bn/i.test(navigator.language || "") ? "bn" : "en";
  const t = (k, v) => {
    let s = I[lang][k] ?? I.en[k] ?? k;
    if (v) s = s.replace(/\{(\w+)\}/g, (_, n) => (v[n] ?? ""));
    return s;
  };
  const other = () => (lang === "bn" ? "en" : "bn");
  const nm = (o) => (lang === "bn" && o.bn ? o.bn : o.name);          // name in the chosen language
  const nm2 = (o) => (lang === "bn" ? o.name : o.bn || "");           // name in the other language (shown small)
  const tx = (o, k) => (lang === "bn" && o[k + "Bn"] ? o[k + "Bn"] : o[k]); // desc / badge / notes
  const UNITS = { kg: "কেজি", g: "গ্রাম", L: "লিটার", ml: "মিলি", pcs: "পিস" };
  const wtBn = (w) => String(w).replace(/(\d)\s*items\b/, "$1টি পণ্য").replace(/\b(kg|g|L|ml|pcs)\b/g, (u) => UNITS[u]);
  const wt = (w) => (lang === "bn" ? wtBn(w) : String(w));
  const vatLabel = () => (lang === "bn" && S.vatLabelBn ? S.vatLabelBn : S.vatLabel);

  // ---------- helpers ----------
  const fmt = (n) => S.currency + Math.round(n).toLocaleString("en-IN");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const itemsTotal = (ids) => ids.reduce((s, id) => s + (byId[id]?.price || 0), 0);
  const pct = (x) => Math.round(x * 1000) / 10;
  function kgOf(p) {
    const m = /([\d.]+)\s*(kg|g)\b/.exec(p.weight); if (!m || p.items) return 0;
    return m[2] === "kg" ? +m[1] : +m[1] / 1000;
  }
  // price per kg, worked out from the weight in data.js (empty for litres, pieces and bundles)
  function perKg(p) { const kg = kgOf(p); return kg ? (/≈|~/.test(p.weight) ? "≈ " : "") + t("perkg", { price: fmt(p.price / kg) }) : ""; }
  function tierFor(count) { return S.bundleTiers.find((x) => count >= x.min) || { off: 0 }; }
  const unitOf = (p) => t("unit." + ({ bottle: "bottle", jar: "jar", sack: "bag", bundle: "box" }[p.art] || "pack"));

  const ICON = {
    wa: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 1.8a8.2 8.2 0 1 1-4.2 15.2l-.4-.2-2.8.7.8-2.7-.3-.4A8.2 8.2 0 0 1 12 3.8zM8.7 7.8c-.2 0-.5.1-.7.4-.3.3-1 1-1 2.3s1 2.7 1.2 2.9c.1.2 2 3.1 4.9 4.3 2.4.9 2.9.8 3.4.7.5-.1 1.7-.7 1.9-1.3.2-.7.2-1.2.2-1.3-.1-.1-.3-.2-.6-.4l-1.9-.9c-.3-.1-.5-.1-.7.1l-.9 1.1c-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.8-.8-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.1c-.2-.5-.4-.4-.6-.4h-.6z"/></svg>`,
    phone: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>`,
    people: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm7.5 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM9 13c-3.3 0-7 1.6-7 4.2V20h14v-2.8C16 14.6 12.3 13 9 13zm7.5 0c-.5 0-1 0-1.5.1 1.6 1 2.5 2.4 2.5 4.1V20H22v-2.8c0-2.5-3.2-4.2-5.5-4.2z"/></svg>`,
    trash: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>`,
    check: `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M4 12.5l5 5L20 6.5"/></svg>`,
  };

  // ---------- toast (short status message, optionally with an Undo button) ----------
  function toast(msg, action) {
    const el = $("#toast");
    el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button" class="toast-btn" id="toastAct">${esc(action.label)}</button>` : ""}`;
    if (action) $("#toastAct").onclick = () => { el.classList.remove("show"); action.fn(); };
    el.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("show"), action ? 7000 : 2600);
  }

  // ---------- cart state ----------
  // cart: [{key, type:'item'|'box', id?, qty, name?, items?:{id:qty}}]   box: builder selection {id: qty}
  function cleanCart(list) {
    return (Array.isArray(list) ? list : []).map((l) => {
      if (!l || !(l.qty > 0)) return null;
      if (l.type === "box") {
        const items = Object.fromEntries(Object.entries(l.items || {}).filter(([id, q]) => byId[id] && q > 0));
        return Object.keys(items).length ? { ...l, items, qty: Math.min(MAX_QTY, Math.floor(l.qty)) } : null;
      }
      return byId[l.id] ? { ...l, qty: Math.min(MAX_QTY, Math.floor(l.qty)) } : null;
    }).filter(Boolean);
  }
  const cleanBox = (b) => Object.fromEntries(Object.entries(b && typeof b === "object" ? b : {}).filter(([id, q]) => byId[id] && byId[id].cat !== "bundles" && q > 0));
  let cart = cleanCart(load("tf_cart", []));
  let box = cleanBox(load("tf_box", {}));
  let boxName = "";
  function persist() { save("tf_cart", cart); save("tf_box", box); updateCount(); }
  const cartCount = () => cart.reduce((s, l) => s + l.qty, 0);
  function boxPrice(items) {
    const ids = Object.keys(items); const gross = ids.reduce((s, id) => s + byId[id].price * items[id], 0);
    const off = tierFor(ids.length).off; return { gross, off, net: Math.round(gross * (1 - off)) };
  }
  function linePrice(l) {
    if (l.type === "box") { const b = boxPrice(l.items); return { unit: b.net, gross: b.gross * l.qty, net: b.net * l.qty }; }
    const p = byId[l.id]; if (!p) return { unit: 0, gross: 0, net: 0 };
    const gross = p.items ? itemsTotal(p.items) : p.price;
    return { unit: p.price, gross: gross * l.qty, net: p.price * l.qty };
  }
  function totals() {
    let gross = 0, net = 0; cart.forEach((l) => { const x = linePrice(l); gross += x.gross; net += x.net; });
    const vat = Math.round(net * S.vatRate);
    return { gross, savings: gross - net, net, vat, shipping: S.shippingFee, total: net + vat + S.shippingFee };
  }
  const qtyOf = (id) => cart.find((x) => x.type === "item" && x.id === id)?.qty || 0;
  const lineName = (l) => (l.type === "box" ? l.name : nm(byId[l.id]));
  function addItem(id, qty = 1) {
    const l = cart.find((x) => x.type === "item" && x.id === id);
    if (l) l.qty = Math.min(MAX_QTY, l.qty + qty); else cart.push({ key: "i-" + id, type: "item", id, qty: Math.min(MAX_QTY, qty) });
    persist();
  }
  function setQty(key, qty) {
    const i = cart.findIndex((x) => x.key === key); if (i < 0) return;
    if (qty <= 0) {
      const gone = cart[i]; cart.splice(i, 1); persist();
      toast(t("toast.removed", { name: lineName(gone) }), { label: t("undo"), fn: () => {
        if (!cart.some((x) => x.key === gone.key)) cart.splice(Math.min(i, cart.length), 0, gone);
        persist(); syncCart();
      } });
    } else { cart[i].qty = Math.min(MAX_QTY, qty); persist(); }
  }
  function updateCount() {
    const n = cartCount(), tot = totals().total;
    if (n > updateCount.n) [$("#tabCart"), $("#cartLink")].forEach((el) => { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); });
    updateCount.n = n;
    $("#cartCount").textContent = n; $("#cartTotal").textContent = n ? fmt(tot) : "";
    $("#tabCount").textContent = n; $("#tabCount").hidden = !n;
    $("#tabTotal").textContent = n ? fmt(tot) : t("tab.cart");
    const label = n ? t("cart.aria", { n, total: fmt(tot) }) : t("cart.aria.empty");
    $("#cartLink").setAttribute("aria-label", label); $("#tabCart").setAttribute("aria-label", label);
  }

  // ---------- contact (built from SHOP.phone in data.js) ----------
  function contact() {
    const raw = String(S.phone || ""); let d = raw.replace(/\D/g, "");
    const ready = !/x/i.test(raw) && d.length >= 10;
    if (d.startsWith("0")) d = "88" + d; else if (!d.startsWith("880")) d = "880" + d;
    return { ready, wa: ready ? `https://wa.me/${d}` : "#/faq/contact", tel: ready ? `tel:+${d}` : "#/faq/contact", show: ready ? raw : "" };
  }
  function contactBtns(waText) {
    const c = contact();
    const wa = c.ready ? `${c.wa}?text=${encodeURIComponent(waText || t("wa.hello"))}` : c.wa;
    return `<a class="btn btn-wa" data-contact="wa" href="${esc(wa)}"${c.ready ? ` target="_blank" rel="noopener"` : ""}>${ICON.wa}<span>${t("contact.wa")}</span></a>
      <a class="btn btn-call" data-contact="tel" href="${esc(c.tel)}">${ICON.phone}<span>${c.ready ? t("contact.callnum", { phone: esc(c.show) }) : t("contact.call")}</span></a>`;
  }

  // ---------- views: pieces ----------
  // Real product photos: assets/products/<id>.jpg covers the drawn art; the label sticker stays on top.
  // A pack whose photo has loaded gets the class "has-photo": styles.css then zooms the photo so the product
  // fills the frame and turns the sticker into a corner tag that sits beside the product, not on top of it.
  const noPhoto = new Set(); // ids whose photo is missing, so we do not ask for it again on every redraw
  const hasPhoto = new Set([].concat(load("tf_photos", [])).filter((x) => typeof x === "string")); // ids whose photo has loaded (remembered, so pages do not shift on the next visit)
  const photoBg = {}; // id -> background colour of that photo
  document.addEventListener("load", (e) => {
    const el = e.target; if (!el || !el.classList || !el.classList.contains("photo")) return;
    const m = /products\/([^/]+)\.jpg/.exec(el.getAttribute("src") || "");
    if (m && !hasPhoto.has(m[1])) { hasPhoto.add(m[1]); save("tf_photos", [...hasPhoto]); }
    const pk = el.closest(".pack"); if (pk) pk.classList.add("has-photo");
    // Paint the frame in the photo's own studio-background colour (its top-right pixel), so that when the
    // photo is moved sideways to make room for the sticker no differently coloured strip shows beside it.
    if (m && !photoBg[m[1]]) {
      try {
        const cv = document.createElement("canvas"); cv.width = cv.height = 1; const cx = cv.getContext("2d");
        cx.drawImage(el, el.naturalWidth - 4, 3, 1, 1, 0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data;
        photoBg[m[1]] = `rgb(${d[0]},${d[1]},${d[2]})`;
      } catch (err) { console.warn("Could not read the photo background colour", err); } // e.g. opened as a local file
    }
    if (pk && m && photoBg[m[1]]) pk.style.backgroundColor = photoBg[m[1]];
    const cd = el.closest(".card"); if (cd) cd.classList.add("photo-card");
  }, true);
  document.addEventListener("error", (e) => {
    const el = e.target; if (!el || !el.classList || !el.classList.contains("photo")) return;
    const m = /products\/([^/]+)\.jpg/.exec(el.getAttribute("src") || ""); if (!m) return;
    noPhoto.add(m[1]);
    if (hasPhoto.delete(m[1])) save("tf_photos", [...hasPhoto]); // the photo was there on an earlier visit and is gone now
    const pk = el.closest(".pack"); if (pk) { pk.classList.remove("has-photo"); pk.style.backgroundColor = ""; }
    const cd = el.closest(".card"); if (cd) cd.classList.remove("photo-card");
  }, true);
  function pack(p, big = false) {
    const tray = window.isTray(p), pid = p.id.replace(/^box-.*/, "b-custom");
    const photo = noPhoto.has(pid) ? "" : `<img class="photo" src="assets/products/${pid}.jpg" alt="" loading="lazy" onerror="this.remove()">`;
    return `<div class="pack ${tray ? "" : "other"} ${p.art === "bundle" ? "bundle" : ""} ${hasPhoto.has(pid) ? "has-photo" : ""} ${big ? "big" : ""}" ${photoBg[pid] ? `style="background-color:${photoBg[pid]}"` : ""} role="img" aria-label="${esc(t("pack.alt", { name: nm(p), weight: wt(p.weight) }))}">${window.packageArt(p)}${photo}
      <div class="label" aria-hidden="true"><div class="lt"><img src="${LOGO}" alt=""><div><b>${esc(p.name)}</b><span class="tag-bn">${esc(p.bn)}</span></div></div>
      <div class="lp"><span>${esc(wt(p.weight))}</span><span>${fmt(p.price)}</span></div></div></div>`;
  }
  // "Illustrative photo" note under a product photo (SHOP.photosIllustrative in data.js). styles.css shows it
  // only when the pack before it really carries a photo.
  const photoNote = (p) => (S.photosIllustrative && !p.realPhoto ? `<span class="photo-note">${t("photo.note")}</span>` : "");
  // Photo credit, product page only: `photoCredit` on a product in data.js (a picture by someone else, used under its licence).
  function photoCredit(p) {
    const c = p.photoCredit; if (!c || !c.by) return "";
    const link = (text, url) => (/^https?:\/\//i.test(String(url || "")) ? `<a class="tlink" lang="en" href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : `<span lang="en">${esc(text)}</span>`);
    const who = [link(c.by, c.url), c.license ? link(c.license, c.licenseUrl) : ""].filter(Boolean).join(", ");
    return `<span class="photo-credit">${t("photo.credit", { who })}${c.edited ? " " + t("photo.edited") : ""}</span>`;
  }
  function stepper(kind, id, q, name, extra = "") {
    const [dec, inc] = { card: ["dec", "inc"], box: ["bdec", "binc"], line: ["cdec", "cinc"] }[kind];
    return `<div class="qty ${extra}" role="group" aria-label="${esc(t("qty.group", { name }))}">
      <button type="button" data-${dec}="${esc(id)}" aria-label="${esc(t("qty.dec", { name }))}">−</button>
      <span class="qv"><b>${q}</b>${kind === "card" ? `<i>${t("incart")}</i>` : kind === "box" ? `<i>${t("inbox")}</i>` : ""}</span>
      <button type="button" data-${inc}="${esc(id)}" aria-label="${esc(t("qty.inc", { name }))}" ${q >= MAX_QTY ? "disabled" : ""}>+</button></div>`;
  }
  function cardActions(p) {
    const q = qtyOf(p.id);
    return q ? stepper("card", p.id, q, nm(p), "qty-wide")
      : `<button type="button" class="btn btn-primary add" data-add="${p.id}" aria-label="${esc(t("add.aria", { name: nm(p), weight: wt(p.weight) }))}">${t("add")}</button>`;
  }
  function priceBlock(p) {
    const was = p.items ? itemsTotal(p.items) : 0, pk = perKg(p);
    return `<div class="price-row"><span class="price">${fmt(p.price)}</span> <span class="unit">/ ${unitOf(p)}</span>${was > p.price ? ` <s>${fmt(was)}</s>` : ""}</div>
      ${pk ? `<div class="per-kg">${pk}</div>` : ""}
      ${was > p.price ? `<div class="save-line">${t("save", { amt: fmt(was - p.price), pct: Math.round((1 - p.price / was) * 100) })}</div>` : ""}
      ${p.serves ? `<div class="serves">${ICON.people}<span>${t("serves", { n: esc(p.serves) })}</span></div>` : ""}`;
  }
  const names = (p) => `<h3>${esc(nm(p))}</h3>`;
  const subline = (p) => `<div class="bn"><span lang="${other()}">${esc(nm2(p))}</span> · <span class="meta">${esc(wt(p.weight))}</span></div>`;
  function card(p) {
    const badge = tx(p, "badge");
    return `<article class="card ${qtyOf(p.id) ? "in-cart" : ""} ${hasPhoto.has(p.id) ? "photo-card" : ""}" data-card="${p.id}">
      ${badge ? `<span class="badge">${esc(badge)}</span>` : ""}
      <a class="card-link" href="#/product/${p.id}">${pack(p)}${photoNote(p)}${names(p)}</a>
      ${subline(p)}${priceBlock(p)}
      <div class="actions">${cardActions(p)}</div></article>`;
  }
  function refreshCards(id) {
    $$(id ? `[data-card="${id}"]` : "[data-card]").forEach((el) => {
      const p = byId[el.dataset.card]; if (!p) return;
      el.classList.toggle("in-cart", !!qtyOf(p.id)); $(".actions", el).innerHTML = cardActions(p);
    });
  }
  const bambooSVG = () => {
    let s = `<svg class="bamboo" viewBox="0 0 1200 400" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">`;
    const stalks = [[860, 6, .55], [930, 9, .8], [1010, 7, 1], [1080, 10, .7], [1150, 8, .5], [60, 7, .25]];
    stalks.forEach(([x, w, o]) => {
      s += `<g opacity="${o}"><rect x="${x}" y="-10" width="${w}" height="430" rx="${w / 2}" fill="#7cac49"/>`;
      for (let y = 40; y < 400; y += 72 + (x % 17)) s += `<rect x="${x - 2}" y="${y}" width="${w + 4}" height="4" rx="2" fill="#1e4d2b" opacity=".5"/>`;
      for (let k = 0; k < 3; k++) { const y = 70 + k * 110 + (x % 30), dir = k % 2 ? 1 : -1;
        s += `<path d="M${x + w / 2},${y} q${dir * 40},-10 ${dir * 78},12 q${-dir * 40},4 ${-dir * 78},-12Z" fill="#7cac49"/>`;
        s += `<path d="M${x + w / 2},${y + 8} q${dir * 30},-2 ${dir * 58},20 q${-dir * 32},-2 ${-dir * 58},-20Z" fill="#2d6a3c" opacity=".7"/>`; }
      s += `</g>`;
    });
    return s + `</svg>`;
  };
  function marketCard() {
    const [lo, hi] = M.muttonPerKg; const ours = byId["m-curry-1"];
    return `<section class="market" aria-label="${esc(t("market.title"))}"><div>
      <h3>${t("market.title")}</h3>
      <div class="big">${fmt(lo)} – ${fmt(hi)} <span class="big-unit">${t("market.perkg")}</span></div>
      <p>${esc(tx(M, "notes"))} ${t("market.updated", { date: esc(M.updated) })} <a href="#/prices">${t("market.link")} →</a></p></div>
      <div class="ours"><div>${t("market.ours")}</div><div class="big">${fmt(ours.price / (kgOf(ours) || 1))}<span class="big-unit"> ${t("market.perkg")}</span></div>
      <div>${t("market.oursnote")}</div></div></section>`;
  }
  const head = (c, link) => `<h2 class="section">${esc(nm(c))} <small lang="${other()}">${esc(nm2(c))}</small>${link ? `<a class="see-all" href="${link[0]}">${link[1]} →</a>` : ""}</h2>`;
  function howItWorks() {
    return `<section class="how" aria-labelledby="howTitle"><h2 class="section" id="howTitle">${t("how.title")}</h2>
      <ol class="steps">${[1, 2, 3].map((i) => `<li><span class="num" aria-hidden="true">${i}</span><div><b>${t(`how.${i}.t`)}</b><p>${t(`how.${i}.d`)}</p></div></li>`).join("")}</ol></section>`;
  }
  // ---------- delivery days (Bangladesh time: UTC+6, no daylight saving) ----------
  const DAY = 864e5, bdNow = () => new Date(Date.now() + 6 * 36e5); // read with getUTC*()
  const cutoffPassed = () => bdNow().getUTCHours() >= S.orderCutoffHour;
  const firstDay = () => (cutoffPassed() ? 2 : 1); // days from today until the first possible delivery
  const dayISO = (offset) => new Date(bdNow().getTime() + offset * DAY).toISOString().slice(0, 10);
  function dayLabel(iso, rel = true) {
    const d = new Date(iso + "T00:00:00Z"), diff = Math.round((d - new Date(dayISO(0) + "T00:00:00Z")) / DAY);
    const wd = t("cal.days").split(",")[d.getUTCDay()], mo = t("cal.months").split(",")[d.getUTCMonth()];
    const date = lang === "bn" ? `${wd}, ${d.getUTCDate()} ${mo}` : `${wd} ${d.getUTCDate()} ${mo}`;
    return rel && diff === 1 ? `${t("day.tomorrow")} (${date})` : date;
  }
  const hourLabel = (h) => (lang === "bn" ? `${t("time." + (h < 12 ? "am" : h < 16 ? "noon" : h < 18 ? "pm" : "night"))} ${String(h % 12 || 12).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d])}টা` : `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`);
  // Honest delivery promise, worked out from SHOP.orderCutoffHour and the current time.
  const promiseText = () => t(cutoffPassed() ? "promise.late" : "promise.today", { time: hourLabel(S.orderCutoffHour), day: dayLabel(dayISO(firstDay())) });
  const promiseHTML = () => `<p class="promise"><span aria-hidden="true">🚚</span><span>${esc(promiseText())}</span></p>`;
  function slotLabel(o) { // delivery day + time window of a saved order, in the chosen language
    const w = S.deliverySlots[o.slotIdx], day = o.customer && o.customer.slotDay;
    return day && w ? `${dayLabel(day, false)}, ${nm(w)}` : o.slot || "";
  }
  // "Goes well with" (cooking pairings from data.js) and the real box discount
  const goesWith = (p) => ((p && (p.goesWith || (S.goesWith || {})[p.cat])) || []).map((id) => byId[id]).filter((x) => x && x.id !== p.id);
  function boxTip() {
    const lo = [...S.bundleTiers].sort((a, b) => a.min - b.min)[0];
    return lo ? `<a class="box-tip" href="#/builder"><span aria-hidden="true">🎁</span><span>${t("tip.box", { n: lo.min, pct: pct(lo.off) })}</span><b>${t("nav.builder")} →</b></a>` : "";
  }
  const areaLabel = (name) => { const a = S.deliveryAreas.find((x) => x.name === name); return a ? nm(a) : name; };
  function trust() {
    return `<section class="trust" aria-labelledby="trustTitle"><h2 class="section" id="trustTitle">${t("trust.title")}</h2>
      <div class="trust-grid">
        <div class="panel"><h3><span aria-hidden="true">🚚</span> ${t("trust.areas.t")}</h3><p>${t("trust.areas.d")}</p>
          <ul class="chips">${S.deliveryAreas.map((a) => `<li>${esc(nm(a))}</li>`).join("")}</ul></div>
        <div class="panel"><h3><span aria-hidden="true">🕗</span> ${t("trust.times.t")}</h3><p>${esc(promiseText())} ${t("trust.times.d")}</p>
          <ul class="chips">${S.deliverySlots.map((s) => `<li>${esc(nm(s))}</li>`).join("")}</ul></div>
        <div class="panel"><h3><span aria-hidden="true">🌙</span> ${t("trust.halal.t")}</h3><p>${t("trust.halal.d")}</p>
          <h3><span aria-hidden="true">❄️</span> ${t("trust.fresh.t")}</h3><p>${t("trust.fresh.d")}</p></div>
        <div class="panel contact-panel"><h3><span aria-hidden="true">💬</span> ${t("trust.contact.t")}</h3><p>${t("trust.contact.d")}</p>
          <div class="row">${contactBtns()}</div></div>
      </div></section>`;
  }

  // ---------- cart lines, bill and mini-cart drawer ----------
  function lineHTML(l, mini) {
    const x = linePrice(l), name = lineName(l);
    let thumb, title, sub;
    if (l.type === "box") {
      const b = boxPrice(l.items);
      thumb = `<div>${pack({ ...byId["b-family"], id: l.key, name: l.name, bn: l.name, weight: "" })}</div>`;
      title = `📦 ${esc(l.name)}`;
      sub = `<div class="sub">${Object.entries(l.items).map(([id, q]) => `${q}× ${esc(nm(byId[id]))} (${esc(wt(byId[id].weight))})`).join(", ")}</div>
        ${b.off ? `<div class="sub good">${t("box.offline", { pct: pct(b.off) })}</div>` : ""}`;
    } else {
      const p = byId[l.id];
      thumb = `<a href="#/product/${p.id}" tabindex="-1" aria-hidden="true">${pack(p)}</a>`;
      title = `<a href="#/product/${p.id}">${esc(nm(p))}</a>`;
      sub = `<div class="sub">${esc(wt(p.weight))} · ${t("each", { price: fmt(p.price) })}</div>`;
    }
    return `<div class="line ${mini ? "mini-line" : ""}" data-line="${esc(l.key)}">${thumb}
      <div class="line-info"><h4>${title}</h4>${sub}</div>
      <div class="right"><b class="line-total">${fmt(x.net)}</b>${stepper("line", l.key, l.qty, name)}
      <button type="button" class="link-btn" data-crm="${esc(l.key)}" aria-label="${esc(t("remove.aria", { name }))}">${ICON.trash}<span>${t("remove")}</span></button></div></div>`;
  }
  function summaryRows(x) {
    return `<div class="sum-row"><span>${t("sum.items")}</span><span>${fmt(x.gross)}</span></div>
      ${x.savings ? `<div class="sum-row"><span>${t("sum.savings")}</span><span class="good">−${fmt(x.savings)}</span></div>` : ""}
      <div class="sum-row"><span>${t("sum.subtotal")}</span><span>${fmt(x.net)}</span></div>
      <div class="sum-row"><span>${esc(vatLabel())}</span><span>${fmt(x.vat)}</span></div>
      <div class="sum-row"><span>${t("sum.delivery")}</span><span class="free">${x.shipping ? fmt(x.shipping) : t("sum.free")}</span></div>
      <div class="sum-row total"><span>${t("sum.total")}</span><span>${fmt(x.total)}</span></div>`;
  }
  function summary(x, cta) {
    return `<aside class="summary" aria-label="${esc(t("sum.title"))}"><h3>${t("sum.title")}</h3>${summaryRows(x)}<div class="cta">${cta}</div>
      <p class="note">💵 ${t("sum.note")}</p></aside>`;
  }

  const drawer = $("#drawer"), drawerPanel = $(".drawer", drawer);
  let drawerOpen = false, drawerReturn = null, drawerAdded = null;
  const INERT = [".skip", ".topbar", ".header", "#catbar", "#app", ".footer", "#tabbar"];
  function renderDrawer() {
    const n = cartCount(), x = totals();
    $("#drawerTitle").textContent = n ? t("drawer.title", { n }) : t("cart.title");
    $("#drawerClose").setAttribute("aria-label", t("drawer.close"));
    const added = drawerAdded && cart.some((l) => l.key === drawerAdded.key) ? `<p class="added">${ICON.check}<span>${esc(t("drawer.added", { name: drawerAdded.name }))}</span></p>` : "";
    $("#drawerBody").innerHTML = n ? added + cart.map((l) => lineHTML(l, true)).join("")
      : `<div class="empty"><div class="ico" aria-hidden="true">🛒</div><p>${t("cart.empty.t")}</p></div>`;
    $("#drawerFoot").innerHTML = n ? `
      ${x.savings ? `<div class="sum-row small opt"><span>${t("sum.savings")}</span><span class="good">−${fmt(x.savings)}</span></div>` : ""}
      <div class="sum-row small"><span>${t("sum.subtotal")}</span><span>${fmt(x.net)}</span></div>
      <div class="sum-row small"><span>${esc(vatLabel())}</span><span>${fmt(x.vat)}</span></div>
      <div class="sum-row small"><span>${t("sum.delivery")}</span><span class="free">${x.shipping ? fmt(x.shipping) : t("sum.free")}</span></div>
      <div class="sum-row total"><span>${t("sum.total")}</span><span>${fmt(x.total)}</span></div>
      <div class="drawer-actions"><button type="button" class="btn btn-ghost" data-close-drawer>${t("continue")}</button>
      <a class="btn btn-primary" id="drawerCheckout" href="#/checkout">${t("checkout")}</a></div>
      <p class="note center">💵 ${t("cod.short")}</p>`
      : `<div class="drawer-actions"><button type="button" class="btn btn-primary" data-close-drawer>${t("continue")}</button></div>`;
  }
  function openDrawer(returnSel, added) {
    drawerReturn = returnSel || null; drawerAdded = added || null;
    renderDrawer();
    if (drawerOpen) return;
    drawerOpen = true; clearTimeout(openDrawer._t);
    drawer.hidden = false; void drawer.offsetWidth; drawer.classList.add("open");
    document.documentElement.classList.add("drawer-open");
    INERT.forEach((s) => { const el = $(s); if (el) el.inert = true; });
    drawerPanel.focus({ preventScroll: true });
  }
  function closeDrawer(restoreFocus = true) {
    if (!drawerOpen) return;
    drawerOpen = false; drawer.classList.remove("open");
    document.documentElement.classList.remove("drawer-open");
    INERT.forEach((s) => { const el = $(s); if (el) el.inert = false; });
    openDrawer._t = setTimeout(() => { if (!drawerOpen) drawer.hidden = true; }, 260);
    if (restoreFocus) { const el = (drawerReturn && $(drawerReturn)) || app; el.focus({ preventScroll: true }); }
  }
  drawer.addEventListener("keydown", (e) => { // keep Tab inside the open drawer
    if (e.key !== "Tab") return;
    const f = $$("a[href], button:not([disabled]), input, [tabindex='0']", drawerPanel).filter((el) => el.offsetParent !== null);
    if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || a === drawerPanel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawerOpen) { e.preventDefault(); closeDrawer(); } });

  // ---------- orders are sent to the shop by WhatsApp ----------
  const lineShown = (l) => (lang === "bn" && l.nameBn ? l.nameBn : l.name);
  // Plain-text order for the WhatsApp message (customer's language, line breaks, no HTML).
  function orderMessage(o) {
    const x = o.totals, cu = o.customer, L = [];
    L.push(t("msg.title", { id: o.id }), `${t("msg.date")}: ${new Date(o.at).toLocaleString("en-GB")}`, "");
    o.lines.forEach((l, i) => {
      L.push(`${i + 1}) ${lineShown(l)} × ${l.qty} = ${fmt(l.amount)}`);
      (l.parts || []).forEach((p) => L.push(`    - ${p.q}× ${lineShown(p)}`));
    });
    L.push("", `${t("sum.items")}: ${fmt(x.gross)}`);
    if (x.savings) L.push(`${t("sum.savings")}: −${fmt(x.savings)}`);
    L.push(`${t("sum.subtotal")}: ${fmt(x.net)}`, `${vatLabel()}: ${fmt(x.vat)}`, `${t("sum.delivery")}: ${x.shipping ? fmt(x.shipping) : t("sum.free")}`,
      `${t("sum.total")}: ${fmt(x.total)}`, t("ord.payment"), "",
      `${t("msg.name")}: ${cu.name}`, `${t("msg.mobile")}: ${cu.phone}`, `${t("msg.address")}: ${cu.address}`, `${t("msg.area")}: ${cu.area}`,
      `${t("msg.city")}: ${areaLabel(cu.city)}`, `${t("co.slot")}: ${slotLabel(o)}`);
    if (cu.note) L.push(`${t("ord.note")}: ${cu.note}`);
    return L.join("\n");
  }
  function reorder(id) { // put an earlier order back in the cart, at today's prices
    const o = load("tf_orders", []).find((x) => x.id === id); if (!o) return;
    const lines = cleanCart(o.cart), left = (Array.isArray(o.cart) ? o.cart.length : 0) - lines.length;
    if (!lines.length) { toast(t("reorder.none")); return; }
    lines.forEach((l, i) => { if (l.type === "box") cart.push({ ...l, key: `box-${Date.now()}-${i}` }); else addItem(l.id, l.qty); });
    persist();
    if (route === "cart") render({ keep: true }); else { refreshCards(); openDrawer(`[data-reorder="${id}"]`); }
    toast(left > 0 ? t("reorder.some", { n: left }) : t("reorder.done"));
  }
  function markSent(id) {
    const os = load("tf_orders", []), o = os.find((x) => x.id === id);
    if (o && !o.sentAt) { o.sentAt = Date.now(); save("tf_orders", os); }
  }

  // ---------- views: pages ----------
  let route = "", routeArg = "";
  const views = {
    home() {
      const hero = byId["m-curry-1"], staples = (S.staples || []).map((id) => byId[id]).filter(Boolean), skip = new Set(staples.map((p) => p.id));
      const pick = (cat, n) => P.filter((p) => p.cat === cat && !(cat === "mutton" && skip.has(p.id))).slice(0, n).map(card).join("");
      const cat = (id) => C.find((c) => c.id === id);
      const more = (id) => `<a class="btn btn-ghost more-btn" href="#/shop/${id}">${t("home.more", { n: P.filter((p) => p.cat === id).length, name: esc(nm(cat(id))) })} →</a>`;
      const last = load("tf_orders", [])[0];
      const again = last && cleanCart(last.cart).length ? `<section class="again panel" aria-labelledby="againTitle"><div><h2 id="againTitle">${t("again.title")}</h2>
        <p>${t("again.d", { date: esc(new Date(last.at).toLocaleDateString("en-GB")), items: esc(last.lines.map((l) => `${l.qty}× ${lineShown(l)}`).join(", ")) })}</p></div>
        <button type="button" class="btn btn-primary" data-reorder="${esc(last.id)}">${t("reorder")}</button></section>` : "";
      const perk = (i, ico) => `<li class="perk"><span class="ico" aria-hidden="true">${ico}</span><div><b>${t(`perk.${i}.t`)}</b><span class="d">${t(`perk.${i}.d`)}</span></div></li>`;
      return `<section class="hero">${bambooSVG()}
        <div class="hero-head"><h1>${t("hero.h1")}</h1><p>${t("hero.p")}</p></div>
        <a class="hero-pack" href="#/product/${hero.id}" aria-label="${esc(`${nm(hero)}, ${wt(hero.weight)}, ${fmt(hero.price)}`)}">${pack(hero, true)}${photoNote(hero)}</a>
        <div class="hero-act"><div class="row"><a class="btn btn-primary btn-lg" id="heroCta" href="#/shop/mutton">${t("hero.cta1")}</a><a class="btn btn-ghost btn-lg hero-2nd" href="#/builder">${t("hero.cta2")}</a></div>
        ${promiseHTML()}<p class="cod-pill">💵 ${t("cod.big")}</p></div></section>
        <ul class="perks">${perk(1, "🐐")}${perk(2, "🚚")}${perk(3, "💵")}${perk(4, "🌙")}</ul>
        ${again}
        ${staples.length ? `<h2 class="section">${t("quick.title")}</h2><p class="section-sub">${t("quick.sub")}</p><div class="hscroll" id="quickAdd">${staples.map(card).join("")}</div>` : ""}
        ${head(cat("mutton"), ["#/shop/mutton", t("seeall")])}
        <p class="section-sub">${t("home.mutton.sub")}</p>
        <div class="grid home-grid">${pick("mutton", 8)}</div>${more("mutton")}
        ${head(cat("bundles"), ["#/builder", t("home.bundles.link")])}
        <p class="section-sub">${t("home.bundles.sub")}</p>
        <div class="grid">${pick("bundles", 4)}</div>${boxTip()}
        ${howItWorks()}
        <div class="gap"></div>${marketCard()}
        ${head(cat("oils"), ["#/shop/oils", t("seeall")])}
        <div class="grid home-grid two">${pick("oils", 4)}</div>${more("oils")}
        ${head(cat("organic"), ["#/shop/organic", t("seeall")])}
        <div class="grid home-grid two">${pick("organic", 4)}</div>${more("organic")}
        ${trust()}`;
    },
    shop(catId) {
      const c = C.find((x) => x.id === catId);
      if (!c) {
        return `<nav class="crumbs" aria-label="${esc(t("crumbs"))}"><a href="#/">${t("tab.home")}</a> / ${t("shop.all")}</nav>
          <h1 class="section first">${t("shop.all")}</h1>
          <p class="section-sub">${t("shop.sub", { n: P.length })}</p>
          <div class="cat-tiles">${C.map((x) => `<a href="#/shop/${x.id}"><b>${esc(nm(x))}</b><span>${t("shop.count", { n: P.filter((p) => p.cat === x.id).length })}</span></a>`).join("")}
            <a href="#/builder"><b>${t("nav.builder")}</b><span>${t("shop.buildhint", { pct: pct(Math.max(...S.bundleTiers.map((x) => x.off))) })}</span></a></div>
          ${C.map((x) => `${head(x, [`#/shop/${x.id}`, t("seeall")])}<div class="grid">${P.filter((p) => p.cat === x.id).map(card).join("")}</div>`).join("")}`;
      }
      const list = P.filter((p) => p.cat === c.id);
      return `<nav class="crumbs" aria-label="${esc(t("crumbs"))}"><a href="#/">${t("tab.home")}</a> / <a href="#/shop">${t("tab.shop")}</a> / ${esc(nm(c))}</nav>
        <h1 class="section first">${esc(nm(c))} <small lang="${other()}">${esc(nm2(c))}</small></h1>
        <p class="section-sub">${t("shop.sub", { n: list.length })}</p>
        <div class="grid">${list.map(card).join("")}</div>
        ${c.id === "mutton" ? `<div class="gap"></div>${marketCard()}` : ""}`;
    },
    search(q) {
      const s = q.toLowerCase(); const list = P.filter((p) => [p.name, p.bn, p.desc, p.descBn, p.cat].join(" ").toLowerCase().includes(s));
      return `<h1 class="section first">${t("search.title", { q: esc(q) })}</h1><p class="section-sub">${t("search.found", { n: list.length })}</p>
        ${list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<div class="empty"><div class="ico" aria-hidden="true">🔍</div><p>${t("search.none")}</p><a class="btn btn-primary" href="#/shop">${t("shop.all")}</a></div>`}`;
    },
    product(id) {
      const p = byId[id]; if (!p) return views.notfound();
      const c = C.find((x) => x.id === p.cat), badge = tx(p, "badge"), q = qtyOf(p.id);
      const inc = p.items ? `<div class="inside"><b>${t("pdp.inside")}</b>${p.items.map((i) => `<div class="mini"><span>${esc(nm(byId[i]))} · ${esc(wt(byId[i].weight))}</span><span>${fmt(byId[i].price)}</span></div>`).join("")}
        <div class="mini"><span>${t("pdp.yousave")}</span><b class="good">${fmt(itemsTotal(p.items) - p.price)}</b></div></div>` : "";
      const kind = p.cat === "mutton" ? "m" : p.cat === "oils" ? "o" : p.cat === "bundles" ? "b" : "g";
      const facts = [1, 2, 3, 4].map((i) => [t(`fact.${kind}${i}.k`), kind === "b" && i === 1 ? String(p.items.length) : t(`fact.${kind}${i}.v`)]);
      const goes = goesWith(p).slice(0, 3), gids = new Set(goes.map((x) => x.id));
      const rel = P.filter((x) => x.cat === p.cat && x.id !== p.id && !gids.has(x.id)).slice(0, 4);
      return `<nav class="crumbs" aria-label="${esc(t("crumbs"))}"><a href="#/">${t("tab.home")}</a> / <a href="#/shop/${c.id}">${esc(nm(c))}</a> / ${esc(nm(p))}</nav>
        <section class="pdp"><div class="pdp-media">${pack(p, true)}${photoNote(p)}${photoCredit(p)}</div><div class="pdp-info">
          ${badge ? `<span class="badge static">${esc(badge)}</span>` : ""}
          <h1>${esc(nm(p))}</h1><div class="bn"><span lang="${other()}">${esc(nm2(p))}</span> · ${esc(wt(p.weight))}</div>
          <div class="pdp-price">${priceBlock(p)}</div>
          <p class="incart-note" id="pdpIn" ${q ? "" : "hidden"}>${ICON.check}<span>${t("pdp.incart", { n: q })}</span></p>
          <div class="row pdp-buy"><div class="qty" role="group" aria-label="${esc(t("qty.group", { name: nm(p) }))}"><button type="button" id="pdpDec" aria-label="${esc(t("qty.dec", { name: nm(p) }))}">−</button><span class="qv"><b id="pdpQty">1</b></span><button type="button" id="pdpInc" aria-label="${esc(t("qty.inc", { name: nm(p) }))}">+</button></div>
          <button type="button" class="btn btn-primary btn-lg grow" id="pdpAdd">${t("add")}</button></div>
          ${p.cat !== "bundles" ? `<button type="button" class="btn btn-ghost wide" id="pdpBox">${t("pdp.tobox")}</button>` : ""}
          ${promiseHTML()}<p class="note">💵 ${t("pdp.note")}</p>
          <p class="desc">${esc(tx(p, "desc"))}</p>${inc}
          <dl class="facts">${facts.map(([k, v]) => `<div class="fact"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
          <div class="row">${contactBtns(t("wa.product", { name: p.name, weight: p.weight }))}</div></div></section>
        ${goes.length ? `<h2 class="section">${t("pdp.goes")}</h2><p class="section-sub">${t("pdp.goes.sub")}</p><div class="grid" id="goesWith">${goes.map(card).join("")}</div>${p.cat !== "bundles" ? boxTip() : ""}` : ""}
        ${rel.length ? `<h2 class="section">${t("pdp.related")}</h2><div class="grid">${rel.map(card).join("")}</div>` : ""}
        <div class="actionbar buybar"><div class="ab-total"><span>${esc(nm(p))} · ${esc(wt(p.weight))}</span><b>${fmt(p.price)}</b></div><button type="button" class="btn btn-primary btn-lg" id="pdpAddBar">${t("add")}</button></div>`;
    },
    builder() {
      const sel = P.filter((p) => p.cat !== "bundles");
      const tiers = [...S.bundleTiers].reverse();
      return `<h1 class="section first">${t("box.title")} <small lang="${other()}">${lang === "bn" ? I.en["box.title"] : I.bn["box.title"]}</small></h1>
        <p class="section-sub">${t("box.sub")} ${tiers.map((x) => t("box.tier", { min: x.min, pct: pct(x.off) })).join(" · ")}.</p>
        <div class="builder"><div>
          ${C.filter((c) => c.id !== "bundles").map((c) => `<h2 class="sub-head">${esc(nm(c))} <span lang="${other()}">${esc(nm2(c))}</span></h2>
            <div class="grid">${sel.filter((p) => p.cat === c.id).map(pickCard).join("")}</div>`).join("")}
        </div><aside class="box-summary" id="boxSummary" aria-label="${esc(t("box.yours"))}">${boxSummaryHTML()}</aside></div>
        <div class="actionbar" id="boxBar">${boxBarHTML()}</div>`;
    },
    cart() {
      if (!cart.length) return `<div class="empty"><div class="ico" aria-hidden="true">🛒</div><h1>${t("cart.empty.t")}</h1><p>${t("cart.empty.d")}</p>
        <div class="row center"><a class="btn btn-primary btn-lg" href="#/shop/mutton">${t("hero.cta1")}</a><a class="btn btn-ghost btn-lg" href="#/shop">${t("shop.all")}</a></div></div>`;
      const x = totals(), inCart = new Set(), sug = [];
      cart.forEach((l) => (l.type === "box" ? Object.keys(l.items) : [l.id, ...(byId[l.id].items || [])]).forEach((i) => inCart.add(i)));
      inCart.forEach((i) => goesWith(byId[i]).forEach((g) => { if (!inCart.has(g.id) && !sug.includes(g)) sug.push(g); }));
      return `<h1 class="section first">${t("cart.title")}</h1>${promiseHTML()}
        <div class="cart-wrap"><div>${cart.map((l) => lineHTML(l, false)).join("")}
          <a class="btn btn-ghost" href="#/shop">← ${t("continue")}</a></div>
          ${summary(x, `<a class="btn btn-primary btn-lg wide" href="#/checkout">${t("checkout")} · ${fmt(x.total)}</a>`)}</div>
        ${sug.length ? `<h2 class="section">${t("cart.goes")}</h2><p class="section-sub">${t("pdp.goes.sub")}</p><div class="grid" id="cartGoes">${sug.slice(0, 4).map(card).join("")}</div>` : ""}${boxTip()}
        <div class="actionbar"><div class="ab-total"><span>${t("sum.total")}</span><b>${fmt(x.total)}</b></div><a class="btn btn-primary btn-lg" href="#/checkout">${t("checkout")}</a></div>`;
    },
    checkout() {
      if (!cart.length) { location.replace("#/cart"); return ""; }
      const x = totals(), f = load("tf_customer", {}), ready = contact().ready;
      const field = (id, label, control, hint) => `<div class="field ${id === "fAddr" ? "full" : ""}"><label for="${id}">${label}</label>${control}${hint ? `<div class="hint" id="${id}Hint">${hint}</div>` : ""}<div class="err" id="${id}Err" aria-live="polite"></div></div>`;
      const days = Array.from({ length: S.deliveryDays || 1 }, (_, i) => dayISO(firstDay() + i));
      const slotVals = days.flatMap((d) => S.deliverySlots.map((_, w) => `${d}|${w}`)), slotSel = slotVals.includes(f.slot) ? f.slot : slotVals[0];
      return `<nav class="crumbs" aria-label="${esc(t("crumbs"))}"><a href="#/cart">← ${t("co.back")}</a></nav>
        <h1 class="section first">${t("co.title")}</h1>
        <div class="cod-hero"><span class="ico" aria-hidden="true">💵</span><div><b>${t("cod.big")}</b><span>${t("cod.sub")}</span></div></div>
        <div class="cart-wrap">
        <form class="panel" id="coForm" novalidate>
          <h2 class="panel-h">${t("co.details")}</h2>
          <div class="form">
          ${field("fName", t("co.name"), `<input id="fName" name="name" type="text" autocomplete="name" autocapitalize="words" value="${esc(f.name || "")}" required aria-required="true" aria-describedby="fNameErr">`)}
          ${field("fPhone", t("co.phone"), `<input id="fPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" maxlength="20" value="${esc(f.phone || "")}" required aria-required="true" aria-describedby="fPhoneHint fPhoneErr">`, t("co.phone.hint"))}
          ${field("fCity", t("co.city"), `<select id="fCity" name="city">${S.deliveryAreas.map((a) => `<option value="${esc(a.name)}" ${f.city === a.name ? "selected" : ""}>${esc(nm(a))}</option>`).join("")}</select>`)}
          ${field("fArea", t("co.area"), `<input id="fArea" name="area" type="text" autocomplete="address-level2" placeholder="${esc(t("co.area.ph"))}" value="${esc(f.area || "")}" required aria-required="true" aria-describedby="fAreaErr">`)}
          ${field("fAddr", t("co.address"), `<textarea id="fAddr" name="address" rows="2" autocomplete="street-address" placeholder="${esc(t("co.address.ph"))}" required aria-required="true" aria-describedby="fAddrErr">${esc(f.address || "")}</textarea>`)}
          </div>
          <fieldset class="slots"><legend>${t("co.slot")}</legend><p class="note slot-note">${esc(promiseText())}</p>
            ${days.map((d) => `<div class="slot-day">${esc(dayLabel(d))}</div>${S.deliverySlots.map((sl, w) => `<label class="chip"><input type="radio" name="slot" value="${d}|${w}" aria-label="${esc(`${dayLabel(d)}, ${nm(sl)}`)}" ${slotSel === `${d}|${w}` ? "checked" : ""}><span>${esc(nm(sl))}</span></label>`).join("")}`).join("")}</fieldset>
          <details class="note-field"><summary>${t("co.note")}</summary>
            <label for="fNote" class="sr-only">${t("co.note")}</label><input id="fNote" name="note" type="text" maxlength="200" placeholder="${esc(t("co.note.ph"))}"></details>
          <h2 class="panel-h">${t("co.payment")}</h2><div class="pay">
            <label class="on"><input type="radio" name="pay" value="cod" checked> <div><b>${t("cod.name")}</b><small>${t("co.cod.d")}</small></div></label>
            <label class="off"><input type="radio" name="pay" value="bkash" disabled> <div><span class="bkash">bKash</span> <b>${t("co.bkash")}</b><small>${t("soon")}</small></div></label>
          </div>
          <p class="note help-line">${t("co.help")}</p><div class="row">${contactBtns()}</div>
        </form>
        ${summary(x, `<p class="next-note ${ready ? "" : "warn"}" id="nextNote">${t(ready ? "co.next" : "co.off")}</p><button class="btn btn-primary btn-lg wide" id="placeOrder" form="coForm" type="submit">${t("co.place")} · ${fmt(x.total)}</button><p class="note center">${t("co.youpay", { total: fmt(x.total) })}</p>`)}</div>
        <div class="actionbar paybar"><p class="ab-note ${ready ? "" : "warn"}" id="nextNoteBar">${t(ready ? "co.next.short" : "co.off.short")}</p><div class="ab-total"><span>${t("sum.total")}</span><b>${fmt(x.total)}</b><small>${t("cod.name")}</small></div><button class="btn btn-primary btn-lg" id="placeOrderBar" form="coForm" type="submit">${t("co.place")}</button></div>`;
    },
    order(id) {
      const o = load("tf_orders", []).find((x) => x.id === id); if (!o) return views.notfound();
      const c = contact(), slot = slotLabel(o), sent = !!o.sentAt;
      const wa = c.ready ? esc(`${c.wa}?text=${encodeURIComponent(orderMessage(o))}`) : "";
      const oid = `<b>${esc(o.id)}</b>`, total = `<b>${fmt(o.totals.total)}</b>`;
      // Orders reach the shop by WhatsApp. Three honest states: number not set up / ready to send / sent.
      const step = !c.ready
        ? `<div class="send-step warn no-print" id="sendStep" tabindex="-1" data-state="off"><div class="ico" aria-hidden="true">⚠️</div>
            <h1>${t("ord.off.t")}</h1><p>${t("ord.off.d", { id: oid })}</p><p class="note">${t("ord.off.saved")}</p></div>`
        : !sent
          ? `<div class="send-step no-print" id="sendStep" tabindex="-1" data-state="ready">
            <h1>${t("ord.step.t")}</h1><p>${t("ord.step.d", { id: oid })}</p>
            <a class="btn btn-send" id="waOrder" data-wasend="${esc(o.id)}" href="${wa}" target="_blank" rel="noopener">${ICON.wa}<span>${t("ord.send")}</span></a>
            <p class="note">${t("ord.step.hint")}</p>
            <p class="cash-ready">💵 ${t("co.youpay", { total })}</p>
            <p class="note"><a class="tlink" id="orderCall" href="${esc(c.tel)}">${t("ord.step.call", { phone: esc(c.show) })}</a></p></div>`
          : `<div class="send-step done no-print" id="sendStep" tabindex="-1" data-state="sent"><div class="tick" aria-hidden="true">✅</div>
            <h1>${t("ord.thanks", { name: esc(o.customer.name.split(" ")[0]) })}</h1>
            <p class="sent-msg">${t("ord.sent.d", { phone: `<b>${esc(o.customer.phone)}</b>` })}</p>
            <div class="row center"><a class="btn btn-call" id="orderCall" href="${esc(c.tel)}">${ICON.phone}<span>${t("ord.sent.call")}</span></a>
            <a class="btn btn-ghost" id="waOrder" data-wasend="${esc(o.id)}" href="${wa}" target="_blank" rel="noopener">${ICON.wa}<span>${t("ord.sendagain")}</span></a></div>
            <p class="cash-ready">💵 ${t("ord.cash", { total })}</p></div>`;
      return `<section class="success">${step}
        <div class="panel invoice"><div class="inv-head"><img src="${LOGO}" alt="Taraban Farms"><div><b>${t("ord.invoice")} ${esc(o.id)}</b><div class="note">${new Date(o.at).toLocaleString("en-GB")}</div></div></div>
          <p class="note">${esc(o.customer.name)} · ${esc(o.customer.phone)}<br>${esc(o.customer.address)}, ${esc(o.customer.area)}, ${esc(areaLabel(o.customer.city))}<br>${t("co.slot")}: ${esc(slot)}${o.customer.note ? `<br>${t("ord.note")}: ${esc(o.customer.note)}` : ""}</p>
          <table class="ptable"><thead><tr><th>${t("ord.item")}</th><th class="num">${t("ord.qty")}</th><th class="num">${t("ord.amount")}</th></tr></thead><tbody>
          ${o.lines.map((l) => `<tr><td>${esc(lineShown(l))}${l.parts ? `<div class="note">${l.parts.map((x) => `${x.q}× ${esc(lineShown(x))}`).join(", ")}</div>` : ""}</td><td class="num">${l.qty}</td><td class="num">${fmt(l.amount)}</td></tr>`).join("")}</tbody></table>
          ${summaryRows(o.totals)}<p class="note">${t("ord.payment")}</p></div>
        <div class="row center no-print"><button type="button" class="btn btn-ghost" onclick="print()">${t("ord.print")}</button><a class="btn btn-ghost" href="#/orders">${t("orders.title")}</a><button type="button" class="btn btn-ghost" data-reorder="${esc(o.id)}">${t("reorder")}</button><a class="btn btn-primary" href="#/">${t("continue")}</a></div></section>`;
    },
    orders() {
      const os = load("tf_orders", []), ready = contact().ready;
      return `<h1 class="section first">${t("orders.title")}</h1>${os.length ? `<p class="section-sub">${t("orders.sub")}</p><div class="order-list">
        ${os.map((o) => `<article class="panel order-card" data-order="${esc(o.id)}">
          <div class="oc-head"><a class="tlink" href="#/order/${esc(o.id)}"><b>${esc(o.id)}</b></a><span class="status ${o.sentAt ? "sent" : "unsent"}">${t(o.sentAt ? "orders.sent" : "orders.notsent")}</span></div>
          <p class="note">${new Date(o.at).toLocaleDateString("en-GB")} · ${t("co.slot")}: ${esc(slotLabel(o))}</p>
          <p class="oc-items">${esc(o.lines.map((l) => `${l.qty}× ${lineShown(l)}`).join(", "))}</p>
          <div class="oc-foot"><b class="price">${fmt(o.totals.total)}</b><div class="row"><a class="btn btn-ghost" href="#/order/${esc(o.id)}">${t(!o.sentAt && ready ? "orders.send" : "orders.view")}</a><button type="button" class="btn btn-primary" data-reorder="${esc(o.id)}">${t("reorder")}</button></div></div></article>`).join("")}</div>`
        : `<div class="empty"><div class="ico" aria-hidden="true">📦</div><p>${t("orders.none")}</p><a class="btn btn-primary" href="#/shop">${t("shop.all")}</a></div>`}`;
    },
    prices() {
      const oursP = byId["m-curry-1"], ours = oursP.price / (kgOf(oursP) || 1); const max = Math.max(...M.history.map((h) => h.value), ours) * 1.1;
      const cuts = P.filter((p) => p.cat === "mutton");
      return `<h1 class="section first">${t("prices.title")} <small lang="${other()}">${lang === "bn" ? I.en["nav.prices"] : I.bn["nav.prices"]}</small></h1>
        <p class="section-sub">${t("prices.sub")}</p>
        ${marketCard()}<div class="gap"></div><div class="cart-wrap"><div class="panel"><h2 class="panel-h">${t("prices.chart")}</h2>
          <div class="bars" role="img" aria-label="${esc(M.history.map((h) => `${nm({ name: h.label, bn: h.bn })}: ${fmt(h.value)}`).join(", ") + `, ${t("prices.ours")}: ${fmt(ours)}`)}">${M.history.map((h) => `<div class="bar"><b>${fmt(h.value)}</b><div style="height:${(h.value / max) * 120}px"></div><span>${esc(nm({ name: h.label, bn: h.bn }))}</span></div>`).join("")}
          <div class="bar ours"><b>${fmt(ours)}</b><div style="height:${(ours / max) * 120}px"></div><span>${t("prices.ours")}</span></div></div>
          <h2 class="panel-h">${t("prices.bycut")}</h2><div class="table-scroll"><table class="ptable"><thead><tr><th>${t("prices.cut")}</th><th>${t("prices.pack")}</th><th class="num">${t("prices.packprice")}</th><th class="num">${t("prices.perkg")}</th></tr></thead><tbody>
          ${cuts.map((p) => `<tr><td><a class="tlink" href="#/product/${p.id}">${esc(nm(p))}</a></td><td>${esc(wt(p.weight))}</td><td class="num">${fmt(p.price)}</td><td class="num">${kgOf(p) ? fmt(p.price / kgOf(p)) : "—"}</td></tr>`).join("")}</tbody></table></div></div>
          <aside class="panel"><h2 class="panel-h">${t("prices.sources")}</h2>${M.sources.map((s) => `<p><a class="tlink" lang="en" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></p>`).join("")}
          <p class="note">${t("prices.note", { date: esc(M.updated) })}</p></aside></div>`;
    },
    faq() {
      const tiers = [...S.bundleTiers].reverse().map((x) => t("box.tier", { min: x.min, pct: pct(x.off) })).join(", ");
      const vars = { vat: esc(vatLabel()), tiers };
      const c = contact();
      return `<h1 class="section first">${t("faq.title")}</h1>
        ${howItWorks()}
        <div class="faq">${[7, 1, 2, 3, 4, 5, 6].map((i) => `<details ${i === 7 ? "open" : ""}><summary>${t(`faq.${i}.q`)}</summary><p>${t(`faq.${i}.a`, vars)}</p></details>`).join("")}</div>
        ${trust()}
        <section class="panel contact-box" id="contact" tabindex="-1" aria-labelledby="contactTitle"><h2 class="panel-h" id="contactTitle">${t("contact.title")}</h2>
          <p>${c.ready ? t("contact.ready", { phone: `<b>${esc(c.show)}</b>` }) : t("contact.soon")}</p>
          ${c.ready ? `<div class="row">${contactBtns()}</div>` : `<a class="btn btn-primary" href="#/shop">${t("shop.all")}</a>`}</section>`;
    },
    notfound() { return `<div class="empty"><div class="ico" aria-hidden="true">🌿</div><h1>${t("nf.title")}</h1><a class="btn btn-primary" href="#/">${t("nf.home")}</a></div>`; },
  };

  // ---------- Build-a-box pieces ----------
  const pickActions = (p) => (box[p.id] ? stepper("box", p.id, box[p.id], nm(p), "qty-wide")
    : `<button type="button" class="btn btn-ghost add" data-binc="${p.id}" aria-label="${esc(t("box.add.aria", { name: nm(p), weight: wt(p.weight) }))}">${t("box.add")}</button>`);
  const pickCard = (p) => `<article class="card pick ${box[p.id] ? "on" : ""}" data-pick="${p.id}">
      ${pack(p)}${photoNote(p)}${names(p)}${subline(p)}
      <div class="price-row"><span class="price">${fmt(p.price)}</span> <span class="unit">/ ${unitOf(p)}</span></div>
      <div class="actions">${pickActions(p)}</div></article>`;
  function boxHint(count) {
    const next = [...S.bundleTiers].reverse().find((x) => count < x.min);
    const now = tierFor(count).off;
    if (!count) return t("box.hint.empty");
    if (next) return t("box.hint.more", { n: next.min - count, pct: pct(next.off), s: next.min - count === 1 ? "" : "s" }) + (now ? " " + t("box.hint.now", { pct: pct(now) }) : "");
    return t("box.hint.max", { pct: pct(now) });
  }
  function boxSummaryHTML() {
    const ids = Object.keys(box), b = boxPrice(box), count = ids.length, tiers = [...S.bundleTiers].reverse();
    return `<h2 class="panel-h">📦 ${t("box.yours")}</h2><p class="box-hint" aria-live="polite">${boxHint(count)}</p>
      <div class="tier"><span class="${count >= 1 && count < tiers[0].min ? "on" : ""}">1–${tiers[0].min - 1}<br>0%</span>${tiers.map((x, i) => { const nx = tiers[i + 1]; const on = count >= x.min && (!nx || count < nx.min); return `<span class="${on ? "on" : ""}">${x.min}+<br>${t("box.off", { pct: pct(x.off) })}</span>`; }).join("")}</div>
      ${ids.length ? ids.map((id) => `<div class="mini"><span>${box[id]} × ${esc(nm(byId[id]))} <span class="note">${esc(wt(byId[id].weight))}</span></span><span>${fmt(byId[id].price * box[id])}</span></div>`).join("") : `<p class="note">${t("box.empty")}</p>`}
      <div class="sum-row"><span>${t("sum.items")}</span><span>${fmt(b.gross)}</span></div>
      <div class="sum-row"><span>${t("box.discount")}</span><span class="good">−${fmt(b.gross - b.net)}</span></div>
      <div class="sum-row total"><span>${t("box.price")}</span><span>${fmt(b.net)}</span></div>
      <label for="boxName" class="box-label">${t("box.name")}</label>
      <input class="box-name" id="boxName" placeholder="${esc(t("box.name.ph"))}" maxlength="40" value="${esc(boxName)}" autocomplete="off">
      <button type="button" class="btn btn-primary btn-lg wide" id="boxAdd" data-boxadd ${ids.length ? "" : "disabled"}>${t("box.tocart")}</button>
      <button type="button" class="link-btn" id="boxClear" data-boxclear ${ids.length ? "" : "hidden"}>${t("box.clear")}</button>`;
  }
  function boxBarHTML() {
    const count = Object.keys(box).length, b = boxPrice(box);
    const next = [...S.bundleTiers].reverse().find((x) => count < x.min);
    const line = next ? t("box.bar.more", { n: next.min - count, pct: pct(next.off) }) : t("box.bar.max", { pct: pct(tierFor(count).off) });
    return `<a class="ab-total" href="#/builder" data-boxjump><b>${count ? `${t("box.bar.count", { n: count })} · ${fmt(b.net)}` : t("box.bar.empty")}</b><span>${line}</span></a>
      <button type="button" class="btn btn-primary btn-lg" data-boxadd ${count ? "" : "disabled"}>${t("box.tocart.short")}</button>`;
  }
  function refreshBuilder(id) {
    if (route !== "builder") return;
    if (id) $$(`[data-pick="${id}"]`).forEach((el) => { el.classList.toggle("on", !!box[id]); $(".actions", el).innerHTML = pickActions(byId[id]); });
    else $$("[data-pick]").forEach((el) => { const p = byId[el.dataset.pick]; el.classList.toggle("on", !!box[p.id]); $(".actions", el).innerHTML = pickActions(p); });
    $("#boxSummary").innerHTML = boxSummaryHTML(); $("#boxBar").innerHTML = boxBarHTML();
  }
  function addBox() {
    if (!Object.keys(box).length) return;
    const name = boxName.trim() || t("box.default");
    const key = "box-" + Date.now();
    cart.push({ key, type: "box", name, items: { ...box }, qty: 1 });
    box = {}; boxName = ""; persist(); refreshBuilder();
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    openDrawer("#app", { key, name });
  }

  // ---------- keep keyboard focus on the same control after a redraw ----------
  const FKEYS = ["add", "inc", "dec", "binc", "bdec", "cinc", "cdec", "crm"];
  const ALT = { dec: "add", inc: "add", bdec: "binc" };
  function keepFocus(fn) {
    const a = document.activeElement; let k = null, v = null, root = null;
    if (a && a.dataset) { k = FKEYS.find((x) => a.dataset[x] != null); if (k) { v = a.dataset[k]; root = a.closest(".drawer") ? drawerPanel : app; } }
    fn();
    if (!k || (document.activeElement && document.activeElement !== document.body && document.contains(a))) return;
    const q = (key) => $(`[data-${key}="${CSS.escape(v)}"]:not([disabled])`, root);
    const el = q(k) || (ALT[k] && q(ALT[k])) || (root === drawerPanel ? $("#drawerClose") : root);
    if (el) el.focus({ preventScroll: true });
  }
  // after the cart changed: redraw whatever shows it
  function syncCart(cardId) {
    keepFocus(() => {
      if (drawerOpen) renderDrawer();
      if (route === "cart") render({ keep: true }); else refreshCards(cardId);
    });
  }

  // ---------- router ----------
  let firstRender = true;
  const TITLES = { "": "title.home", shop: "tab.shop", search: "search.short", builder: "nav.builder", cart: "cart.title", checkout: "co.title", order: "ord.invoice", orders: "orders.title", prices: "prices.title", faq: "faq.title" };
  function render(opts = {}) {
    const parts = location.hash.split("/"); const dec = (s) => { try { return decodeURIComponent(s || ""); } catch { return s || ""; } };
    route = dec(parts[1]); routeArg = dec(parts[2]);
    const view = route === "" ? views.home : Object.prototype.hasOwnProperty.call(views, route) ? views[route] : views.notfound;
    app.innerHTML = view(routeArg);
    document.body.dataset.route = route || "home";
    document.body.classList.toggle("has-actionbar", !!$(".actionbar", app));
    $$("#catbar a, .nav a").forEach((el) => { const on = el.getAttribute("href") === location.hash; el.classList.toggle("active", on); if (on) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current"); });
    const tab = route === "" ? "home" : ["shop", "product", "search"].includes(route) ? "shop" : route === "builder" ? "builder" : ["cart", "checkout"].includes(route) ? "cart" : "";
    $$("#tabbar a").forEach((el) => { const on = el.dataset.tab === tab; el.classList.toggle("active", on); if (on) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current"); });
    const p = route === "product" && byId[routeArg], c = route === "shop" && C.find((x) => x.id === routeArg);
    const pageTitle = p ? nm(p) : c ? nm(c) : TITLES[route] ? t(TITLES[route]) : t("nf.title");
    document.title = route === "" ? t("title.home") : `${pageTitle} — ${t("brand")}`;
    if (!opts.keep) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      if (!firstRender) app.focus({ preventScroll: true });
    }
    firstRender = false;
    bindPage();
  }
  const normPhone = (v) => String(v).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[\s\-().]/g, "").replace(/^\+?88(?=01)/, "");
  const RULES = {
    fName: (v) => (v.trim().length >= 2 ? "" : "err.name"),
    fPhone: (v) => (/^01[3-9]\d{8}$/.test(normPhone(v)) ? "" : "err.phone"),
    fArea: (v) => (v.trim() ? "" : "err.area"),
    fAddr: (v) => (v.trim().length >= 5 ? "" : "err.address"),
  };
  function validate(el) {
    const key = RULES[el.id](el.value), bad = !!key;
    $("#" + el.id + "Err").textContent = bad ? t(key) : "";
    el.setAttribute("aria-invalid", bad ? "true" : "false"); el.closest(".field").classList.toggle("bad", bad);
    return !bad;
  }
  function bindPage() {
    if (route === "product" && byId[routeArg]) {
      const id = routeArg, p = byId[id]; let q = 1; const qs = $("#pdpQty");
      $("#pdpInc").onclick = () => (qs.textContent = q = Math.min(MAX_QTY, q + 1));
      $("#pdpDec").onclick = () => (qs.textContent = q = Math.max(1, q - 1));
      const addNow = (sel) => {
        addItem(id, q); refreshCards(id);
        const n = $("#pdpIn"); n.hidden = false; $("span", n).textContent = t("pdp.incart", { n: qtyOf(id) });
        q = 1; qs.textContent = 1;
        openDrawer(sel, { key: "i-" + id, name: `${nm(p)} (${wt(p.weight)})` });
      };
      $("#pdpAdd").onclick = () => addNow("#pdpAdd"); $("#pdpAddBar").onclick = () => addNow("#pdpAddBar");
      const pb = $("#pdpBox"); if (pb) pb.onclick = () => {
        box[id] = Math.min(MAX_QTY, (box[id] || 0) + q); persist();
        toast(t("toast.tobox"), { label: t("toast.openbox"), fn: () => (location.hash = "#/builder") });
      };
    }
    if (route === "faq" && routeArg === "contact") {
      const el = $("#contact"); if (el) { el.scrollIntoView({ block: "center", behavior: "instant" }); el.focus({ preventScroll: true }); }
    }
    if (route === "checkout" && $("#coForm")) {
      const f = $("#coForm"), req = Object.keys(RULES).map((id) => $("#" + id));
      const draft = () => save("tf_customer", { ...load("tf_customer", {}), name: $("#fName").value.trim(), phone: $("#fPhone").value.trim(), city: $("#fCity").value, area: $("#fArea").value.trim(), address: $("#fAddr").value.trim(), slot: f.querySelector('input[name="slot"]:checked')?.value || "" });
      req.forEach((el) => {
        el.addEventListener("blur", () => { if (el.value.trim() || el.closest(".field").classList.contains("bad")) validate(el); });
        el.addEventListener("input", () => { if (el.closest(".field").classList.contains("bad")) validate(el); });
      });
      f.addEventListener("input", draft); f.addEventListener("change", draft); // keep what was typed, even after a reload
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        const bad = req.filter((el) => !validate(el));
        if (bad.length) {
          bad[0].focus({ preventScroll: true }); bad[0].closest(".field").scrollIntoView({ block: "center", behavior: "smooth" });
          toast(t("err.summary", { n: bad.length, s: bad.length === 1 ? "" : "s" })); return;
        }
        const slotVal = f.querySelector('input[name="slot"]:checked')?.value || "", [slotDay, w] = slotVal.split("|"), slotIdx = +w || 0;
        const customer = { name: $("#fName").value.trim(), phone: normPhone($("#fPhone").value), city: $("#fCity").value, area: $("#fArea").value.trim(), address: $("#fAddr").value.trim(),
          slot: `${slotDay} ${S.deliverySlots[slotIdx].name}`, slotDay, slotIdx, note: $("#fNote").value.trim() };
        save("tf_customer", { ...customer, slot: slotVal, note: "" });
        const x = totals();
        const part = (pid, q) => ({ name: `${byId[pid].name} (${byId[pid].weight})`, nameBn: `${byId[pid].bn} (${wtBn(byId[pid].weight)})`, q });
        const lines = cart.map((l) => {
          if (l.type === "box") return { name: `📦 ${l.name}`, nameBn: `📦 ${l.name}`, qty: l.qty, amount: linePrice(l).net, parts: Object.entries(l.items).map(([pid, q]) => part(pid, q)) };
          const p = byId[l.id], row = { ...part(l.id, 0), qty: l.qty, amount: linePrice(l).net }; delete row.q;
          if (p.items) row.parts = p.items.map((pid) => part(pid, 1));
          return row;
        });
        const id = "TF-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + Math.floor(1000 + Math.random() * 9000);
        const orders = load("tf_orders", []); orders.unshift({ id, at: Date.now(), customer, slot: customer.slot, slotIdx, lines, totals: x, payment: "COD", cart });
        save("tf_orders", orders); cart = []; persist(); location.hash = "#/order/" + id;
      });
    }
  }

  // ---------- static text (header, footer, bottom bar) ----------
  function applyStatic() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$("[data-i18n-attr]").forEach((el) => el.dataset.i18nAttr.split(",").forEach((pair) => { const [a, k] = pair.split(":"); el.setAttribute(a.trim(), t(k.trim())); }));
    $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang ? "true" : "false"));
    $("#catbar").innerHTML = `<a href="#/shop">${t("cat.all")}</a>` + C.map((c) => `<a href="#/shop/${c.id}">${esc(nm(c))}</a>`).join("") + `<a href="#/builder">${t("nav.builder")}</a><a href="#/prices">${t("nav.prices")}</a>`;
    $("#footShop").innerHTML = `<a href="#/shop">${t("cat.all")}</a>` + C.map((c) => `<a href="#/shop/${c.id}">${esc(nm(c))}</a>`).join("") + `<a href="#/builder">${t("nav.builder")}</a>`;
    $("#footContact").innerHTML = contactBtns();
    updateCount();
  }
  function setLang(l) {
    if (!I[l] || l === lang) return;
    lang = l; save("tf_lang", lang); applyStatic();
    keepFocus(() => { render({ keep: true }); if (drawerOpen) renderDrawer(); });
  }

  // ---------- global events ----------
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-drawer]")) { closeDrawer(); return; }
    const send = e.target.closest("[data-wasend]"); // the link itself opens WhatsApp in a new tab
    if (send) {
      markSent(send.dataset.wasend);
      setTimeout(() => { if (route === "order") { render({ keep: true }); const el = $("#sendStep"); if (el) { el.scrollIntoView({ block: "start" }); el.focus({ preventScroll: true }); } } }, 300);
      return;
    }
    const jump = e.target.closest("[data-boxjump]");
    if (jump) { e.preventDefault(); const s = $("#boxSummary"); if (s) { s.scrollIntoView({ block: "start", behavior: "smooth" }); } return; }
    const tabLink = e.target.closest("#tabbar a, .brand"); // tapping the tab you are on scrolls back to the top
    if (tabLink && tabLink.getAttribute("href") === (location.hash || "#/")) window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.lang) setLang(d.lang);
    else if (d.reorder) reorder(d.reorder);
    else if (d.add && route === "cart") { addItem(d.add); render({ keep: true }); toast(t("toast.qty", { n: qtyOf(d.add), name: nm(byId[d.add]) })); }
    else if (d.add) { const p = byId[d.add]; addItem(d.add); refreshCards(d.add); openDrawer(`[data-card="${d.add}"] [data-inc]`, { key: "i-" + d.add, name: `${nm(p)} (${wt(p.weight)})` }); }
    else if (d.inc) { addItem(d.inc); syncCart(d.inc); toast(t("toast.qty", { n: qtyOf(d.inc), name: nm(byId[d.inc]) })); }
    else if (d.dec) { setQty("i-" + d.dec, qtyOf(d.dec) - 1); syncCart(d.dec); if (qtyOf(d.dec)) toast(t("toast.qty", { n: qtyOf(d.dec), name: nm(byId[d.dec]) })); }
    else if (d.binc) { box[d.binc] = Math.min(MAX_QTY, (box[d.binc] || 0) + 1); persist(); keepFocus(() => refreshBuilder(d.binc)); }
    else if (d.bdec) { box[d.bdec]--; if (!(box[d.bdec] > 0)) delete box[d.bdec]; persist(); keepFocus(() => refreshBuilder(d.bdec)); }
    else if (d.cinc) { const l = cart.find((x) => x.key === d.cinc); if (l) { setQty(d.cinc, l.qty + 1); syncCart(); } }
    else if (d.cdec) { const l = cart.find((x) => x.key === d.cdec); if (l) { setQty(d.cdec, l.qty - 1); syncCart(); } }
    else if (d.crm) { setQty(d.crm, 0); syncCart(); }
    else if ("boxadd" in d) addBox();
    else if ("boxclear" in d) { box = {}; boxName = ""; persist(); refreshBuilder(); }
  });
  document.addEventListener("input", (e) => { if (e.target.id === "boxName") boxName = e.target.value; });
  $("#skipLink").addEventListener("click", (e) => { e.preventDefault(); app.focus(); app.scrollIntoView({ block: "start" }); });
  $("#searchForm").addEventListener("submit", (e) => { e.preventDefault(); const q = $("#searchInput").value.trim(); if (q) { location.hash = "#/search/" + encodeURIComponent(q); $("#searchInput").blur(); } });
  window.addEventListener("storage", (e) => { // another tab changed the cart
    if (e.key !== "tf_cart" && e.key !== "tf_box") return;
    cart = cleanCart(load("tf_cart", [])); box = cleanBox(load("tf_box", {})); updateCount();
    if (drawerOpen) renderDrawer();
    if (route !== "checkout") render({ keep: true });
  });
  window.addEventListener("hashchange", () => { closeDrawer(false); render(); });
  $("#year").textContent = new Date().getFullYear();
  applyStatic(); render();
})();
