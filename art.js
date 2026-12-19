/* Package illustrations drawn as inline SVG.
 * Meat follows the look of Black Bengal goat meat: lean, deep brick-red muscle,
 * fine grain, thin creamy-white fat seams, small pale bones (small-framed breed).
 */
(function () {
  const RED = "#9e2b2f", RED2 = "#b8423f", DEEP = "#6e1a20", FAT = "#f4e3d3", BONE = "#efe4cf";

  // seeded random so every product draws the same each time
  function rng(seed) {
    let s = 0; for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  function blob(cx, cy, r, R, n = 9) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * (0.78 + R() * 0.38);
      pts.push([cx + Math.cos(a) * rr * 1.15, cy + Math.sin(a) * rr * 0.9]);
    }
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < n; i++) {
      const p = pts[(i + 1) % n], q = pts[(i + 2) % n];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      d += ` Q${p[0].toFixed(1)},${p[1].toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
    }
    return d + "Z";
  }

  function chunk(cx, cy, r, R, opts = {}) {
    const d = blob(cx, cy, r, R);
    let s = `<path d="${d}" fill="url(#meat)" stroke="${FAT}" stroke-width="${opts.cap ? 4 : 1.5}"/>`;
    // thin marbling: short, broken creamy streaks (Black Bengal meat is lean)
    for (let i = 0; i < 4; i++) {
      const x1 = cx - r * 0.7 + R() * r * 1.0, y1 = cy - r * 0.5 + R() * r * 1.0, len = r * (0.25 + R() * 0.45), dy = (R() - 0.5) * r * 0.4;
      s += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} q${(len / 2).toFixed(1)},${(dy + (R() - .5) * 6).toFixed(1)} ${len.toFixed(1)},${dy.toFixed(1)}" stroke="${FAT}" stroke-width="${(0.8 + R() * 1.4).toFixed(1)}" fill="none" opacity=".75" stroke-linecap="round"/>`;
    }
    // muscle sheen
    s += `<ellipse cx="${cx - r * 0.3}" cy="${cy - r * 0.35}" rx="${r * 0.35}" ry="${r * 0.12}" fill="#fff" opacity=".08"/>`;
    if (opts.bone) s += `<path d="${blob(cx + r * 0.3, cy + r * 0.05, r * 0.2, R, 7)}" fill="${BONE}" stroke="#d8c8a8"/><circle cx="${cx + r * 0.3}" cy="${cy + r * 0.05}" r="${r * 0.06}" fill="#c9a08c"/>`;
    return s;
  }

  const defs = `<defs>
    <linearGradient id="tray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2a2a"/><stop offset="1" stop-color="#121212"/></linearGradient>
    <radialGradient id="meat" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="${RED2}"/><stop offset=".7" stop-color="${RED}"/><stop offset="1" stop-color="${DEEP}"/></radialGradient>
    <radialGradient id="liver" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8a2b35"/><stop offset="1" stop-color="#4a0f18"/></radialGradient>
    <linearGradient id="film" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>`;

  function trayWrap(inner) {
    return `<svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img">${defs}
      <rect x="14" y="18" width="292" height="206" rx="26" fill="url(#tray)"/>
      <rect x="30" y="34" width="260" height="174" rx="16" fill="#1b1b1b" stroke="#333" />
      ${inner}
      <rect x="14" y="18" width="292" height="206" rx="26" fill="url(#film)"/>
    </svg>`;
  }

  const draw = {
    curry(R) { let s = ""; const spots = [[95, 85], [165, 80], [230, 90], [85, 155], [150, 150], [220, 160], [125, 118], [195, 122]];
      spots.forEach(([x, y], i) => s += chunk(x + R() * 8, y + R() * 8, 30 + R() * 6, R, { bone: i % 3 === 0, cap: i % 2 === 0 })); return trayWrap(s); },
    cubes(R) { let s = ""; for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const x = 70 + c * 45 + R() * 6, y = 72 + r * 48 + R() * 6;
      s += `<rect x="${x - 19}" y="${y - 17}" width="${36 + R() * 6}" height="${32 + R() * 5}" rx="7" fill="url(#meat)" transform="rotate(${R() * 24 - 12} ${x} ${y})" stroke="${FAT}" stroke-width="1"/>`; } return trayWrap(s); },
    mince(R) { let s = `<path d="${blob(160, 122, 85, R, 12)}" fill="url(#meat)"/>`;
      for (let i = 0; i < 260; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 80; s += `<circle cx="${160 + Math.cos(a) * d * 1.1}" cy="${122 + Math.sin(a) * d * 0.75}" r="${1.3 + R() * 1.6}" fill="${R() > .82 ? FAT : R() > .5 ? RED2 : DEEP}"/>`; }
      return trayWrap(s); },
    leg(R) { return trayWrap(`<path d="M70,135 C70,80 140,55 200,78 C240,92 250,130 230,160 C210,190 150,195 110,180 C85,170 70,155 70,135Z" fill="url(#meat)" stroke="${FAT}" stroke-width="5"/>
      <path d="M100,120 q40,-30 95,-10 M110,150 q50,10 100,-15" stroke="${FAT}" stroke-width="2.5" fill="none" opacity=".8"/>
      <rect x="225" y="112" width="60" height="18" rx="9" fill="${BONE}" transform="rotate(-18 255 121)"/><circle cx="283" cy="104" r="11" fill="${BONE}"/><circle cx="288" cy="116" r="10" fill="${BONE}"/>`); },
    chops(R) { let s = ""; [[95, 120, -10], [160, 118, 4], [225, 122, 14]].forEach(([x, y, a]) => {
      s += `<g transform="rotate(${a} ${x} ${y})"><rect x="${x - 6}" y="${y - 88}" width="12" height="70" rx="6" fill="${BONE}"/>
      <path d="M${x - 34},${y - 10} C${x - 40},${y - 40} ${x + 40},${y - 40} ${x + 34},${y - 10} C${x + 42},${y + 40} ${x - 42},${y + 40} ${x - 34},${y - 10}Z" fill="url(#meat)" stroke="${FAT}" stroke-width="5"/>
      <path d="M${x - 20},${y} q20,-12 40,0" stroke="${FAT}" stroke-width="2" fill="none"/></g>`; }); return trayWrap(s); },
    shank(R) { let s = ""; [[100, 100], [205, 95], [110, 165], [215, 165]].forEach(([x, y]) => { s += chunk(x, y, 36, R, { cap: true });
      s += `<circle cx="${x}" cy="${y}" r="13" fill="${BONE}" stroke="#d8c8a8" stroke-width="2"/><circle cx="${x}" cy="${y}" r="7" fill="#c9907a"/>`; }); return trayWrap(s); },
    liver(R) { return trayWrap(`<path d="${blob(120, 120, 62, R, 10)}" fill="url(#liver)"/><path d="${blob(210, 118, 55, R, 10)}" fill="url(#liver)"/>
      <ellipse cx="105" cy="100" rx="22" ry="8" fill="#fff" opacity=".12"/><ellipse cx="200" cy="98" rx="18" ry="7" fill="#fff" opacity=".12"/>`); },
    trotters(R) { let s = ""; [70, 130, 190, 250].forEach((x, i) => { s += `<g transform="rotate(${i % 2 ? 8 : -8} ${x} 120)"><rect x="${x - 18}" y="55" width="36" height="110" rx="16" fill="#e8c9b3" stroke="#caa58c"/>
      <path d="M${x - 18},160 l8,26 l10,-12 l10,12 l8,-26Z" fill="#6b4a3a"/><path d="M${x - 10},80 h20 M${x - 12},100 h24" stroke="#caa58c"/></g>`; }); return trayWrap(s); },
    brain(R) { let s = ""; [[115, 120], [210, 120]].forEach(([x, y]) => { s += `<ellipse cx="${x}" cy="${y}" rx="52" ry="40" fill="#f0c9c4" stroke="#d59c98" stroke-width="2"/>`;
      for (let i = 0; i < 7; i++) s += `<path d="M${x - 42 + R() * 10},${y - 25 + i * 8} q20,${R() * 12 - 6} 40,0 t40,0" stroke="#d59c98" stroke-width="2" fill="none"/>`; }); return trayWrap(s); },
    tripe(R) { let s = `<path d="${blob(160, 122, 88, R, 11)}" fill="#efe2cf" stroke="#d6c3a6" stroke-width="2"/>`;
      for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) s += `<rect x="${92 + i * 10}" y="${82 + j * 10}" width="7" height="7" rx="2" fill="#dcc9ad" opacity="${.5 + R() * .5}"/>`; return trayWrap(s); },

    bottle(R, p) { const t = p.tint || "#d9a21b"; return `<svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="160" cy="222" rx="60" ry="8" fill="#000" opacity=".12"/>
      <rect x="146" y="18" width="28" height="22" rx="4" fill="#1e4d2b"/><path d="M148,40 h24 v20 c0,10 30,18 30,40 v110 a12,12 0 0 1 -12,12 h-60 a12,12 0 0 1 -12,-12 v-110 c0,-22 30,-30 30,-40Z" fill="${t}" opacity=".92"/>
      <path d="M148,40 h24 v20 c0,10 30,18 30,40 v110 a12,12 0 0 1 -12,12 h-60 a12,12 0 0 1 -12,-12 v-110 c0,-22 30,-30 30,-40Z" fill="none" stroke="#00000022" stroke-width="2"/>
      <rect x="126" y="96" width="10" height="110" rx="5" fill="#fff" opacity=".28"/></svg>`; },
    jar(R, p) { const t = p.tint || "#d68a12"; return `<svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="160" cy="222" rx="72" ry="9" fill="#000" opacity=".12"/>
      <rect x="104" y="30" width="112" height="30" rx="8" fill="#1e4d2b"/><rect x="104" y="52" width="112" height="6" fill="#7cac49"/>
      <rect x="92" y="60" width="136" height="156" rx="22" fill="${t}"/><rect x="106" y="74" width="12" height="124" rx="6" fill="#fff" opacity=".3"/></svg>`; },
    sack(R, p) { const t = p.tint || "#efe6c8"; return `<svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="160" cy="224" rx="80" ry="9" fill="#000" opacity=".12"/>
      <path d="M95,40 q65,-18 130,0 l-6,22 q16,70 6,150 q-65,16 -130,0 q-10,-80 6,-150Z" fill="${t}" stroke="#b9a77a" stroke-width="2"/>
      <path d="M100,52 q60,-12 120,0" stroke="#7a6a44" stroke-width="3" fill="none" stroke-dasharray="6 5"/></svg>`; },
    pouch(R, p) { const t = p.tint || "#e07a3f"; return `<svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="160" cy="224" rx="70" ry="8" fill="#000" opacity=".12"/>
      <path d="M100,28 h120 l6,186 q-66,10 -132,0Z" fill="#f6f1e2" stroke="#d9cfb4" stroke-width="2"/><rect x="100" y="28" width="120" height="16" fill="#1e4d2b"/>
      <circle cx="160" cy="98" r="30" fill="${t}"/><circle cx="160" cy="98" r="30" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/></svg>`; },
    bundle(R) { return `<svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="160" cy="224" rx="120" ry="10" fill="#000" opacity=".12"/>
      <path d="M50,80 l110,-40 l110,40 v120 l-110,22 l-110,-22Z" fill="#c9a66b"/><path d="M50,80 l110,22 l110,-22 l-110,-40Z" fill="#dcbd85"/>
      <path d="M160,102 v120" stroke="#a7844b" stroke-width="2"/><path d="M105,60 l110,22" stroke="#1e4d2b" stroke-width="10"/>
      <path d="M160,102 l0,120" stroke="#1e4d2b" stroke-width="10" opacity=".9"/></svg>`; },
  };

  // Every drawing gets its own gradient ids. With shared ids the browser uses the first copy on the
  // page, and if that copy sits inside a hidden element (display:none) all the others lose their fill.
  let uid = 0;
  window.packageArt = function (p) {
    const R = rng(p.id);
    const fn = draw[p.art] || draw.curry;
    const u = "-" + (++uid);
    return fn(R, p).replace(/id="(tray|meat|liver|film)"/g, `id="$1${u}"`).replace(/url\(#(tray|meat|liver|film)\)/g, `url(#$1${u})`);
  };
  window.isTray = (p) => !["bottle", "jar", "sack", "pouch", "bundle"].includes(p.art);
})();
