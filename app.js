/* Taraban Farms storefront — vanilla JS single-page app (hash routing). */
(function () {
  const S = window.SHOP, P = window.PRODUCTS, C = window.CATEGORIES, M = window.MARKET;
  const byId = Object.fromEntries(P.map((p) => [p.id, p]));
  const $ = (sel, el = document) => el.querySelector(sel);
  const app = $("#app");
  const LOGO = "assets/logo.png";

  // ---------- helpers ----------
  const fmt = (n) => S.currency + Math.round(n).toLocaleString("en-IN");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2200); }
  const itemsTotal = (ids) => ids.reduce((s, id) => s + (byId[id]?.price || 0), 0);
  function perKg(p) {
    const m = /([\d.]+)\s*(kg|g)\b/.exec(p.weight); if (!m || p.cat !== "mutton") return "";
    const kg = m[2] === "kg" ? +m[1] : +m[1] / 1000; return `${fmt(p.price / kg)}/kg`;
  }
  function tierFor(count) { return S.bundleTiers.find((t) => count >= t.min) || { off: 0 }; }

  // ---------- cart state ----------
  let cart = load("tf_cart", []);   // [{key, type:'item'|'box', id?, qty, name?, items?:{id:qty}}]
  let box = load("tf_box", {});     // builder selection {id: qty}
  function persist() { save("tf_cart", cart); save("tf_box", box); updateCount(); }
  function updateCount() { $("#cartCount").textContent = cart.reduce((s, l) => s + l.qty, 0); }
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
  function addItem(id, qty = 1) {
    const l = cart.find((x) => x.type === "item" && x.id === id);
    if (l) l.qty += qty; else cart.push({ key: "i-" + id, type: "item", id, qty });
    persist(); toast(`Added ${byId[id].name} (${byId[id].weight}) to cart`); rerenderCardQty(id);
  }
  function setQty(key, qty) {
    const l = cart.find((x) => x.key === key); if (!l) return;
    if (qty <= 0) cart = cart.filter((x) => x.key !== key); else l.qty = qty;
    persist();
  }
  const qtyOf = (id) => cart.find((x) => x.type === "item" && x.id === id)?.qty || 0;

  // ---------- views: pieces ----------
  function pack(p, big = false) {
    const tray = window.isTray(p);
    return `<div class="pack ${tray ? "" : "other"} ${big ? "big" : ""}">${window.packageArt(p)}
      <div class="label"><div class="lt"><img src="${LOGO}" alt=""><div><b>${esc(p.name)}</b><span class="tag-bn">${esc(p.bn)}</span></div></div>
      <div class="lp"><span>${esc(p.weight)}</span><span>${fmt(p.price)}</span></div></div></div>`;
  }
  function cardActions(p) {
    const q = qtyOf(p.id);
    return q ? `<div class="qty" data-qty="${p.id}"><button data-dec="${p.id}" aria-label="Decrease">−</button><span>${q}</span><button data-inc="${p.id}" aria-label="Increase">+</button></div><a class="btn btn-ghost btn-sm add" href="#/cart">View cart</a>`
      : `<button class="btn btn-primary btn-sm add" data-add="${p.id}">Add to cart</button>`;
  }
  function card(p) {
    const was = p.items ? itemsTotal(p.items) : 0;
    return `<article class="card" data-card="${p.id}">
      ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ""}
      <a href="#/product/${p.id}" aria-label="${esc(p.name)}">${pack(p)}</a>
      <a href="#/product/${p.id}"><h3>${esc(p.name)}</h3></a>
      <div class="bn">${esc(p.bn)} · <span class="meta">${esc(p.weight)}</span></div>
      <div><span class="price">${fmt(p.price)}</span>${was > p.price ? `<s>${fmt(was)}</s>` : ""} <span class="per-kg">${perKg(p)}</span></div>
      <div class="actions">${cardActions(p)}</div></article>`;
  }
  function rerenderCardQty(id) {
    document.querySelectorAll(`[data-card="${id}"] .actions`).forEach((el) => (el.innerHTML = cardActions(byId[id])));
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
    const [lo, hi] = M.muttonPerKg; const ours = byId["m-curry-1"].price;
    return `<section class="market"><div>
      <h3>Today's mutton price in Dhaka</h3>
      <div class="big">${fmt(lo)} – ${fmt(hi)} <span style="font-size:16px;font-weight:400">per kg</span></div>
      <p style="margin:6px 0 0;font-size:14px">${esc(M.notes)} Updated ${esc(M.updated)}. <a href="#/prices">See tracker &amp; sources →</a></p></div>
      <div class="ours"><div style="font-size:13px">Taraban Black Bengal curry cut</div><div class="big">${fmt(ours)}<span style="font-size:15px;font-weight:400">/kg</span></div>
      <div style="font-size:13px">Pasture-raised, halal, cleaned &amp; delivered free</div></div></section>`;
  }

  // ---------- views: pages ----------
  const views = {
    home() {
      const hero = byId["m-curry-1"];
      const pick = (cat, n) => P.filter((p) => p.cat === cat).slice(0, n).map(card).join("");
      return `<section class="hero">${bambooSVG()}
        <div><h1>Black Bengal mutton,<br><em>farm-fresh</em> to your door.</h1>
        <p>Pasture-raised goat, cut the way Bangladeshi kitchens cook — plus cold-pressed oils and honest organic food. Free delivery. Pay when it arrives.</p>
        <div class="row"><a class="btn btn-primary" href="#/shop/mutton">Shop mutton</a><a class="btn btn-ghost" href="#/builder">Build your own box</a></div></div>
        <div class="hero-pack">${pack(hero, true)}</div></section>
        <div class="perks">
          <div class="perk"><span class="ico">🐐</span><div><b>100% Black Bengal</b>Lean, fine-grained, deep red</div></div>
          <div class="perk"><span class="ico">🚚</span><div><b>Free delivery</b>On every order, no minimum</div></div>
          <div class="perk"><span class="ico">💵</span><div><b>Cash on delivery</b>bKash coming soon</div></div>
          <div class="perk"><span class="ico">🌿</span><div><b>Naturally made</b>No chemicals, no fillers</div></div>
        </div>
        ${marketCard()}
        <h2 class="section">Black Bengal Mutton <small>খাসির মাংস</small><a class="see-all" href="#/shop/mutton">See all →</a></h2>
        <p class="section-sub">Every pack is cut fresh, vacuum-chilled and labelled with weight and price.</p>
        <div class="grid">${pick("mutton", 8)}</div>
        <h2 class="section">Ready Bundles <small>প্যাকেজ</small><a class="see-all" href="#/builder">Or build your own →</a></h2>
        <div class="grid">${pick("bundles", 4)}</div>
        <h2 class="section">Cold-Pressed Oils <small>ঘানি ভাঙা তেল</small><a class="see-all" href="#/shop/oils">See all →</a></h2>
        <div class="grid">${pick("oils", 4)}</div>
        <h2 class="section">Organic Pantry <small>অর্গানিক খাবার</small><a class="see-all" href="#/shop/organic">See all →</a></h2>
        <div class="grid">${pick("organic", 4)}</div>`;
    },
    shop(cat) {
      const c = C.find((x) => x.id === cat) || C[0];
      const list = P.filter((p) => p.cat === c.id);
      return `<div class="crumbs"><a href="#/">Home</a> / ${esc(c.name)}</div>
        <h2 class="section" style="margin-top:0">${esc(c.name)} <small>${esc(c.bn)}</small></h2>
        <p class="section-sub">${list.length} products · free delivery · cash on delivery</p>
        ${c.id === "mutton" ? marketCard() + "<br>" : ""}
        <div class="grid">${list.map(card).join("")}</div>`;
    },
    search(q) {
      const t = q.toLowerCase(); const list = P.filter((p) => (p.name + " " + p.bn + " " + p.desc + " " + p.cat).toLowerCase().includes(t));
      return `<h2 class="section" style="margin-top:0">Results for “${esc(q)}”</h2><p class="section-sub">${list.length} found</p>
        ${list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<div class="empty"><div class="ico">🔍</div>Nothing matched. Try “keema”, “honey” or “oil”.</div>`}`;
    },
    product(id) {
      const p = byId[id]; if (!p) return views.notfound();
      const c = C.find((x) => x.id === p.cat);
      const inc = p.items ? `<div class="panel" style="padding:14px;margin:14px 0"><b>Inside this box</b>${p.items.map((i) => `<div class="mini"><span>${esc(byId[i].name)} · ${esc(byId[i].weight)}</span><span>${fmt(byId[i].price)}</span></div>`).join("")}
        <div class="mini"><span>You save</span><b style="color:var(--leaf)">${fmt(itemsTotal(p.items) - p.price)}</b></div></div>` : "";
      const facts = p.cat === "mutton"
        ? [["Breed", "Black Bengal goat"], ["Age", "8–14 months"], ["Halal", "Hand-slaughtered"], ["Storage", "0–4 °C, 2 days"]]
        : p.cat === "oils" ? [["Method", "Cold / ghani pressed"], ["Refined", "No"], ["Additives", "None"], ["Shelf life", "6–12 months"]]
          : p.cat === "bundles" ? [["Items", p.items.length], ["Delivery", "Free"], ["Pay", "Cash on delivery"], ["Packed", "Fresh, same day"]]
            : [["Source", "Bangladeshi farms"], ["Chemicals", "None"], ["Packed", "Small batches"], ["Delivery", "Free"]];
      const rel = P.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
      return `<div class="crumbs"><a href="#/">Home</a> / <a href="#/shop/${c.id}">${esc(c.name)}</a> / ${esc(p.name)}</div>
        <section class="pdp"><div>${pack(p, true)}</div><div>
          ${p.badge ? `<span class="badge" style="position:static;display:inline-block">${esc(p.badge)}</span>` : ""}
          <h1>${esc(p.name)}</h1><div class="bn">${esc(p.bn)}</div>
          <p><span class="price" style="font-size:30px">${fmt(p.price)}</span> <span class="meta">${esc(p.weight)}</span> <span class="per-kg">${perKg(p)}</span></p>
          <p class="desc">${esc(p.desc)}</p>${inc}
          <div class="facts">${facts.map(([k, v]) => `<div class="fact"><b>${esc(k)}</b>${esc(v)}</div>`).join("")}</div>
          <div class="row"><div class="qty"><button id="pdpDec">−</button><span id="pdpQty">1</span><button id="pdpInc">+</button></div>
          <button class="btn btn-primary" id="pdpAdd">Add to cart</button>
          ${p.cat !== "bundles" ? `<button class="btn btn-ghost" id="pdpBox">+ Add to my box</button>` : ""}</div>
          <p class="note">🚚 Free delivery · 💵 Cash on delivery · VAT added at checkout</p></div></section>
        <h2 class="section">You may also like</h2><div class="grid">${rel.map(card).join("")}</div>`;
    },
    builder() {
      const ids = Object.keys(box); const b = boxPrice(box); const count = ids.length;
      const sel = P.filter((p) => p.cat !== "bundles");
      const tiers = [...S.bundleTiers].reverse();
      const pickCard = (p) => `<article class="card pick ${box[p.id] ? "on" : ""}">
          ${pack(p)}<h3>${esc(p.name)}</h3><div class="bn">${esc(p.bn)} · <span class="meta">${esc(p.weight)}</span></div>
          <div class="price">${fmt(p.price)}</div>
          <div class="actions">${box[p.id] ? `<div class="qty"><button data-bdec="${p.id}">−</button><span>${box[p.id]}</span><button data-binc="${p.id}">+</button></div><span class="note">in box</span>`
            : `<button class="btn btn-ghost btn-sm add" data-binc="${p.id}">Add to box</button>`}</div></article>`;
      return `<h2 class="section" style="margin-top:0">Build your own box <small>নিজের প্যাকেজ</small></h2>
        <p class="section-sub">Mix any mutton cuts, oils and pantry items. ${tiers.map((t) => `${t.min}+ different items: ${t.off * 100}% off`).join(" · ")}.</p>
        <div class="builder"><div>
          ${C.filter((c) => c.id !== "bundles").map((c) => `<h3 style="color:var(--green);margin:18px 0 10px">${esc(c.name)} <span class="bn" style="color:var(--gold);font-weight:400">${esc(c.bn)}</span></h3>
            <div class="grid">${sel.filter((p) => p.cat === c.id).map(pickCard).join("")}</div>`).join("")}
        </div><aside class="box-summary">
          <h3>📦 Your box</h3><div class="note">${count} different item${count === 1 ? "" : "s"}</div>
          <div class="tier"><span class="${count >= 1 && count < 3 ? "on" : ""}">1–2<br>0%</span>${tiers.map((t, i) => { const next = tiers[i + 1]; const on = count >= t.min && (!next || count < next.min); return `<span class="${on ? "on" : ""}">${t.min}+<br>${t.off * 100}% off</span>`; }).join("")}</div>
          ${ids.length ? ids.map((id) => `<div class="mini"><span>${box[id]} × ${esc(byId[id].name)} <span class="note">${esc(byId[id].weight)}</span></span><span>${fmt(byId[id].price * box[id])}</span></div>`).join("") : `<p class="note">Tap “Add to box” on anything you like.</p>`}
          <div class="sum-row" style="margin-top:8px"><span>Items</span><span>${fmt(b.gross)}</span></div>
          <div class="sum-row"><span>Box discount</span><span style="color:var(--leaf)">−${fmt(b.gross - b.net)}</span></div>
          <div class="sum-row total"><span>Box price</span><span>${fmt(b.net)}</span></div>
          <input class="box-name" id="boxName" placeholder="Name your box (e.g. Eid box)" maxlength="40" />
          <button class="btn btn-primary" style="width:100%" id="boxAdd" ${ids.length ? "" : "disabled"}>Add box to cart</button>
          <button class="link-btn" style="margin-top:10px" id="boxClear">Clear box</button>
        </aside></div>`;
    },
    cart() {
      if (!cart.length) return `<div class="empty"><div class="ico">🛒</div><h2>Your cart is empty</h2><p>Fresh Black Bengal mutton is a click away.</p><a class="btn btn-primary" href="#/shop/mutton">Shop mutton</a></div>`;
      const t = totals();
      const rows = cart.map((l) => {
        const x = linePrice(l);
        if (l.type === "box") {
          const b = boxPrice(l.items); const first = byId[Object.keys(l.items)[0]];
          return `<div class="line"><div>${pack({ ...byId["b-family"], id: l.key })}</div><div><h4>📦 ${esc(l.name)}</h4>
            <div class="sub">${Object.entries(l.items).map(([id, q]) => `${q}× ${esc(byId[id].name)} (${esc(byId[id].weight)})`).join(", ")}</div>
            <div class="sub" style="color:var(--leaf)">${Math.round(b.off * 100)}% box discount</div></div>
            <div class="right"><b>${fmt(x.net)}</b><div class="qty"><button data-cdec="${l.key}">−</button><span>${l.qty}</span><button data-cinc="${l.key}">+</button></div><button class="link-btn" data-crm="${l.key}">Remove</button></div></div>`;
        }
        const p = byId[l.id];
        return `<div class="line"><a href="#/product/${p.id}">${pack(p)}</a><div><h4>${esc(p.name)}</h4><div class="sub">${esc(p.bn)} · ${esc(p.weight)} · ${fmt(p.price)} each</div></div>
          <div class="right"><b>${fmt(x.net)}</b><div class="qty"><button data-cdec="${l.key}">−</button><span>${l.qty}</span><button data-cinc="${l.key}">+</button></div><button class="link-btn" data-crm="${l.key}">Remove</button></div></div>`;
      }).join("");
      return `<h2 class="section" style="margin-top:0">Your cart</h2><div class="cart-wrap"><div>${rows}</div>${summary(t, `<a class="btn btn-primary" style="width:100%" href="#/checkout">Checkout · ${fmt(t.total)}</a>`)}</div>`;
    },
    checkout() {
      if (!cart.length) { location.hash = "#/cart"; return ""; }
      const t = totals(); const f = load("tf_customer", {});
      const areas = ["Dhaka", "Chattogram", "Gazipur", "Narayanganj", "Sylhet", "Rajshahi", "Khulna", "Barishal", "Rangpur", "Mymensingh", "Cumilla"];
      return `<h2 class="section" style="margin-top:0">Checkout</h2><div class="cart-wrap">
        <form class="panel" id="coForm" novalidate><h3 style="margin-top:0;color:var(--green)">Delivery details</h3><div class="form">
          <div class="field"><label for="fName">Full name</label><input id="fName" name="name" autocomplete="name" value="${esc(f.name || "")}" required><div class="err"></div></div>
          <div class="field"><label for="fPhone">Mobile number</label><input id="fPhone" name="phone" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" value="${esc(f.phone || "")}" required><div class="err"></div></div>
          <div class="field"><label for="fCity">City / District</label><select id="fCity" name="city">${areas.map((a) => `<option ${f.city === a ? "selected" : ""}>${a}</option>`).join("")}</select><div class="err"></div></div>
          <div class="field"><label for="fArea">Area / Thana</label><input id="fArea" name="area" placeholder="e.g. Dhanmondi" value="${esc(f.area || "")}" required><div class="err"></div></div>
          <div class="field full"><label for="fAddr">Full address</label><textarea id="fAddr" name="address" rows="2" placeholder="House, road, flat" required>${esc(f.address || "")}</textarea><div class="err"></div></div>
          <div class="field"><label for="fSlot">Delivery slot</label><select id="fSlot" name="slot"><option>Tomorrow, 8–11 AM</option><option>Tomorrow, 11 AM–2 PM</option><option>Tomorrow, 4–8 PM</option><option>Day after tomorrow, 8–11 AM</option></select></div>
          <div class="field"><label for="fNote">Note for the butcher (optional)</label><input id="fNote" name="note" placeholder="e.g. small pieces, extra fat off"></div>
        </div>
        <h3 style="color:var(--green)">Payment</h3><div class="pay">
          <label class="on"><input type="radio" name="pay" value="cod" checked> <div><b>Cash on delivery</b><small>Pay the rider in cash when your order arrives.</small></div></label>
          <label class="off"><input type="radio" name="pay" value="bkash" disabled> <div><span class="bkash">bKash</span> <b>Pay with bKash</b><small>Coming soon</small></div></label>
        </div></form>
        ${summary(t, `<button class="btn btn-primary" style="width:100%" form="coForm" type="submit">Place order · ${fmt(t.total)}</button><p class="note" style="text-align:center">You pay ${fmt(t.total)} in cash on delivery.</p>`)}</div>`;
    },
    order(id) {
      const o = load("tf_orders", []).find((x) => x.id === id); if (!o) return views.notfound();
      return `<section class="success"><div class="tick">✅</div><h1 style="color:var(--green);margin:6px 0">Thank you, ${esc(o.customer.name.split(" ")[0])}!</h1>
        <p>Your order <b>${o.id}</b> is confirmed. We'll call <b>${esc(o.customer.phone)}</b> before delivery (${esc(o.customer.slot)}).</p>
        <p>Please keep <b>${fmt(o.totals.total)}</b> ready in cash.</p>
        <div class="panel invoice"><div class="row" style="justify-content:space-between"><img src="${LOGO}" alt="" style="height:70px;width:auto"><div style="text-align:right"><b>Invoice ${o.id}</b><div class="note">${new Date(o.at).toLocaleString("en-GB")}</div></div></div>
          <p class="note">${esc(o.customer.name)} · ${esc(o.customer.address)}, ${esc(o.customer.area)}, ${esc(o.customer.city)}</p>
          <table class="ptable"><tr><th>Item</th><th class="num">Qty</th><th class="num">Amount</th></tr>
          ${o.lines.map((l) => `<tr><td>${esc(l.name)}</td><td class="num">${l.qty}</td><td class="num">${fmt(l.amount)}</td></tr>`).join("")}</table>
          ${summaryRows(o.totals)}<p class="note">Payment: Cash on delivery</p></div>
        <div class="row no-print" style="justify-content:center;margin-top:18px"><button class="btn btn-ghost" onclick="print()">Print invoice</button><a class="btn btn-primary" href="#/">Continue shopping</a></div></section>`;
    },
    orders() {
      const os = load("tf_orders", []);
      return `<h2 class="section" style="margin-top:0">My orders</h2>${os.length ? `<div class="panel"><table class="ptable"><tr><th>Order</th><th>Date</th><th class="num">Total</th><th>Status</th></tr>
        ${os.map((o) => `<tr><td><a style="color:var(--green-2)" href="#/order/${o.id}">${o.id}</a></td><td>${new Date(o.at).toLocaleDateString("en-GB")}</td><td class="num">${fmt(o.totals.total)}</td><td>Confirmed · COD</td></tr>`).join("")}</table></div>`
        : `<div class="empty"><div class="ico">📦</div>No orders yet on this device.</div>`}`;
    },
    prices() {
      const ours = byId["m-curry-1"].price; const max = Math.max(...M.history.map((h) => h.value), ours) * 1.1;
      const cuts = P.filter((p) => p.cat === "mutton");
      return `<h2 class="section" style="margin-top:0">Mutton price tracker <small>আজকের দাম</small></h2>
        <p class="section-sub">What a kilo of mutton costs in Dhaka kitchen markets, and how our Black Bengal cuts compare.</p>
        ${marketCard()}<br><div class="cart-wrap"><div class="panel"><h3 style="margin-top:0;color:var(--green)">Dhaka market, bone-in mutton (৳/kg)</h3>
          <div class="bars">${M.history.map((h) => `<div class="bar"><b>${fmt(h.value)}</b><div style="height:${(h.value / max) * 120}px"></div>${esc(h.label)}</div>`).join("")}
          <div class="bar ours"><b>${fmt(ours)}</b><div style="height:${(ours / max) * 120}px"></div>Taraban</div></div>
          <h3 style="color:var(--green)">Our price per kg, by cut</h3><table class="ptable"><tr><th>Cut</th><th>Pack</th><th class="num">Pack price</th><th class="num">Per kg</th></tr>
          ${cuts.map((p) => `<tr><td><a href="#/product/${p.id}">${esc(p.name)}</a> <span class="bn" style="color:var(--gold)">${esc(p.bn)}</span></td><td>${esc(p.weight)}</td><td class="num">${fmt(p.price)}</td><td class="num">${perKg(p) || "—"}</td></tr>`).join("")}</table></div>
          <aside class="panel"><h3 style="margin-top:0;color:var(--green)">Sources</h3>${M.sources.map((s) => `<p><a style="color:var(--green-2);text-decoration:underline" href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a></p>`).join("")}
          <p class="note">Market prices are for ordinary bone-in mutton at Dhaka bazaars. Black Bengal goat is a premium local breed, prized for lean, tender, fine-grained meat. Updated ${esc(M.updated)}.</p></aside></div>`;
    },
    faq() {
      const q = [["Is delivery really free?", "Yes. Every order ships free, with no minimum."],
        ["How do I pay?", "Cash on delivery. Pay the rider when your order arrives. bKash online payment is coming soon."],
        ["What taxes are included?", `Prices are shown before VAT. ${S.vatLabel} is added as its own line at checkout, so the total you see is the total you pay.`],
        ["How fresh is the mutton?", "Goats are slaughtered halal on the morning of delivery, chilled at 0–4 °C and delivered the same or next day."],
        ["What does Black Bengal mutton look like?", "Deep brick-red, lean, fine-grained meat with thin creamy-white fat and small bones. The breed is small-framed, so pieces are smaller and more tender than imported mutton."],
        ["Can I make my own package?", "Yes. Use Build a box to mix any items. 3+ different items get 5% off, 5+ get 8% off."]];
      return `<h2 class="section" style="margin-top:0">Delivery &amp; payment</h2><div class="faq">${q.map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join("")}</div>`;
    },
    notfound() { return `<div class="empty"><div class="ico">🌿</div><h2>Page not found</h2><a class="btn btn-primary" href="#/">Go home</a></div>`; },
  };

  function summaryRows(t) {
    return `<div class="sum-row"><span>Items</span><span>${fmt(t.gross)}</span></div>
      ${t.savings ? `<div class="sum-row"><span>Bundle savings</span><span style="color:var(--leaf)">−${fmt(t.savings)}</span></div>` : ""}
      <div class="sum-row"><span>Subtotal</span><span>${fmt(t.net)}</span></div>
      <div class="sum-row"><span>${S.vatLabel}</span><span>${fmt(t.vat)}</span></div>
      <div class="sum-row"><span>Delivery</span><span class="free">FREE</span></div>
      <div class="sum-row total"><span>Total (BDT)</span><span>${fmt(t.total)}</span></div>`;
  }
  function summary(t, cta) { return `<aside class="summary"><h3>Order summary</h3>${summaryRows(t)}<div style="margin-top:14px">${cta}</div><p class="note">💵 Cash on delivery · VAT as per Bangladesh NBR rules</p></aside>`; }

  // ---------- router ----------
  function render() {
    const [, route = "", arg = ""] = location.hash.split("/");
    const r = decodeURIComponent(route), a = decodeURIComponent(arg);
    const html = r === "" ? views.home() : views[r] ? views[r](a) : views.notfound();
    app.innerHTML = html;
    document.querySelectorAll("#catbar a").forEach((el) => el.classList.toggle("active", el.getAttribute("href") === location.hash));
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    bindPage(r, a);
  }
  function bindPage(r, a) {
    if (r === "product") {
      let q = 1; const qs = $("#pdpQty");
      $("#pdpInc").onclick = () => (qs.textContent = ++q);
      $("#pdpDec").onclick = () => (qs.textContent = q = Math.max(1, q - 1));
      $("#pdpAdd").onclick = () => addItem(a, q);
      const pb = $("#pdpBox"); if (pb) pb.onclick = () => { box[a] = (box[a] || 0) + q; persist(); toast("Added to your box — open Build a box to finish"); };
    }
    if (r === "builder") {
      $("#boxAdd").onclick = () => {
        const name = $("#boxName").value.trim() || "My custom box";
        cart.push({ key: "box-" + Date.now(), type: "box", name, items: { ...box }, qty: 1 });
        box = {}; persist(); toast(`${name} added to cart`); location.hash = "#/cart";
      };
      $("#boxClear").onclick = () => { box = {}; persist(); render(); };
    }
    if (r === "checkout") {
      $("#coForm").addEventListener("submit", (e) => {
        e.preventDefault(); const f = e.target; let ok = true;
        const setErr = (el, m) => { el.parentElement.querySelector(".err").textContent = m; if (m) ok = false; };
        setErr(f.name, f.name.value.trim().length < 2 ? "Please enter your name" : "");
        const ph = f.phone.value.replace(/[\s-]/g, "").replace(/^\+?88/, "");
        setErr(f.phone, /^01[3-9]\d{8}$/.test(ph) ? "" : "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)");
        setErr(f.area, f.area.value.trim() ? "" : "Please enter your area");
        setErr(f.address, f.address.value.trim().length < 5 ? "Please enter your full address" : "");
        if (!ok) { f.querySelector(".err:not(:empty)")?.previousElementSibling?.focus(); return; }
        const customer = { name: f.name.value.trim(), phone: ph, city: f.city.value, area: f.area.value.trim(), address: f.address.value.trim(), slot: f.slot.value, note: f.note.value.trim() };
        save("tf_customer", customer);
        const t = totals();
        const lines = cart.map((l) => ({ name: l.type === "box" ? `📦 ${l.name}` : `${byId[l.id].name} (${byId[l.id].weight})`, qty: l.qty, amount: linePrice(l).net }));
        const id = "TF-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + Math.floor(1000 + Math.random() * 9000);
        const orders = load("tf_orders", []); orders.unshift({ id, at: Date.now(), customer, lines, totals: t, payment: "COD", cart: cart });
        save("tf_orders", orders); cart = []; persist(); location.hash = "#/order/" + id;
      });
    }
  }

  // global delegated clicks
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button"); if (!t) return;
    const d = t.dataset;
    if (d.add) addItem(d.add);
    else if (d.inc) addItem(d.inc);
    else if (d.dec) { setQty("i-" + d.dec, qtyOf(d.dec) - 1); rerenderCardQty(d.dec); }
    else if (d.binc) { box[d.binc] = (box[d.binc] || 0) + 1; persist(); render(); }
    else if (d.bdec) { box[d.bdec]--; if (box[d.bdec] <= 0) delete box[d.bdec]; persist(); render(); }
    else if (d.cinc) { const l = cart.find((x) => x.key === d.cinc); setQty(d.cinc, l.qty + 1); render(); }
    else if (d.cdec) { const l = cart.find((x) => x.key === d.cdec); setQty(d.cdec, l.qty - 1); render(); }
    else if (d.crm) { setQty(d.crm, 0); render(); }
  });
  $("#searchForm").addEventListener("submit", (e) => { e.preventDefault(); const q = $("#searchInput").value.trim(); if (q) location.hash = "#/search/" + encodeURIComponent(q); });
  $("#catbar").innerHTML = C.map((c) => `<a href="#/shop/${c.id}">${esc(c.name)} <span class="tag-bn">· ${esc(c.bn)}</span></a>`).join("") + `<a href="#/builder">Build a box</a><a href="#/prices">Price tracker</a>`;
  $("#year").textContent = new Date().getFullYear();
  window.addEventListener("hashchange", render);
  updateCount(); render();
})();
