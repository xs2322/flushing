/* ================= v6.0 (internal 6b): the v5.5 layout, plus "Entire city" and the 28 Nov review list =================
   Loaded last. Wraps earlier functions by assignment; changes no tier, threshold or site pick.
     1. No automatic scrolling: the page moves only when the reader clicks a link or changes page.
     2. "Entire city" is the first choice in the district list: all 59 districts on one map. Lenses are greyed out
        until a district is chosen.
     3. Map: lenses hide stations, drop-in centres and park names (a Layers switch brings them back); counted
        restrooms get a restroom sign; lens layers stop at the district line.
     4. Lenses: plain questions, no "Most useful to"; Coverage/ADA states its rule; one closed-restroom symbol
        everywhere; subway restrooms drawn as restrooms; Zoning by type with labelled BIDs; Landmarks show overlaps;
        renames (Zoning requirements, Informal restrooms); long text folds under "More detail".
     5. Informal restrooms: restaurants, cafés, bars, shopping centres, indoor public spaces, with names and addresses;
        loads when the lens opens.
     6. Nearest restroom: a link that shows it on the map, after a search and on the block card.
     7. A plain text guide replaces Pip.
     8. Pages: Directory divider, City comparison as statements, Why FLUSHING as a list, Throne maps with every
        district outlined. */
(function () {
  "use strict";
  const root = document.documentElement;
  root.classList.add("v6");
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const nf = (v) => Math.round(v).toLocaleString();
  const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const lsG = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const BOROS = { 1: "Manhattan", 2: "Bronx", 3: "Brooklyn", 4: "Queens", 5: "Staten Island" };

  /* ---------- 1. no automatic scrolling ---------- */
  let allowUntil = 0;
  const allow = (ms) => (allowUntil = Date.now() + (ms || 900));
  const okScroll = () => Date.now() < allowUntil;
  window.addEventListener("hashchange", () => allow(1200), true);
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("a[href], [data-tab], .v6go, [data-v6r], [data-g]")) allow(900); }, true);
  const _wst = window.scrollTo.bind(window), _ws = window.scroll.bind(window), _wsb = window.scrollBy.bind(window), _siv = Element.prototype.scrollIntoView;
  window.scrollTo = function () { if (okScroll()) return _wst.apply(window, arguments); };
  window.scroll = function () { if (okScroll()) return _ws.apply(window, arguments); };
  window.scrollBy = function () { if (okScroll()) return _wsb.apply(window, arguments); };
  Element.prototype.scrollIntoView = function () { if (okScroll()) return _siv.apply(this, arguments); };

  /* ---------- 2. plain words ---------- */
  const LQ = {
    coverage: ["Coverage / ADA", "Which restrooms here are closed, and which are open all year and wheelchair accessible?"],
    closed: ["Closed now & planned", "Which restrooms are closed, who loses one while they stay closed, and what is planned?"],
    food: ["Informal restrooms", "Where could people find an informal restroom (a restaurant, café, bar, shopping centre or indoor public space), and where is there nothing?"],
    zoning: ["Zoning & BIDs", "What is each block zoned for, and which needy blocks sit inside a Business Improvement District (BID) that could help run a restroom?"],
    zroute: ["Zoning requirements", "What approval would a restroom need on each block, and is there an open land-use application to join?"],
    cityprop: [null, "Is there public land (a park, plaza, or public lot) or City-owned (or leased) property?"],
    publand: [null, "Is there public land (a park, plaza, or public lot) or City-owned (or leased) property?"],
    landmarks: [null, "Does a site need Landmarks Preservation Commission review, or sit in a special purpose district?"],
    flood: [null, "Which blocks that need a restroom are in the flood plain, where a unit would have to be raised or flood-proofed?"],
  };
  LENSES.forEach((L) => { const t = LQ[L.id]; if (t) { if (t[0]) L.name = t[0]; L.q = t[1]; } });
  const qme = $("qme"); if (qme) qme.textContent = "Nearest restroom to me";
  if ($("q")) $("q").placeholder = "Address or place";
  if ($("v52help")) $("v52help").textContent = "? Tour";

  /* ---------- 2b. user error: settings stay inside their ranges ---------- */
  const RANGE = { rate: [0.1, 10, 1], cap: [20, 600, 215], cost: [10000, 1000000, 235000], tmin: [4, 20, 10], speed: [40, 90, 64], det: [1, 2, 1.45] };
  const _P = window.P;
  window.P = function (over) {
    const p = _P.apply(this, arguments);
    if (over) return p;
    const cl = (v, [lo, hi, d], k = 1) => (Number.isFinite(v) ? Math.min(hi * k, Math.max(lo * k, v)) : d * k);
    p.rate = cl(p.rate, RANGE.rate, 0.01); p.cap = cl(p.cap, RANGE.cap); p.cost = cl(p.cost, RANGE.cost);
    p.T = cl(p.T, RANGE.tmin); p.speed = cl(p.speed, RANGE.speed); p.det = cl(p.det, RANGE.det);
    return p;
  };
  Object.entries(RANGE).forEach(([id, [lo, hi, d]]) => {
    const inp = $(id); if (!inp) return;
    inp.addEventListener("change", () => {
      const v = +inp.value;
      if (inp.value.trim() === "" || !Number.isFinite(v) || v < lo || v > hi) {
        inp.value = String(!Number.isFinite(v) || inp.value.trim() === "" ? d : Math.min(hi, Math.max(lo, v)));
        inp.title = `Kept between ${lo} and ${hi}`;
        inp.classList.add("v6fix"); setTimeout(() => inp.classList.remove("v6fix"), 1500);
        inp.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
  });
  // files: too big or the wrong kind are refused before anything reads them
  const FILES = { rrFile: [20, /\.csv$/i], fbound: [50, /\.(geo)?json$|\.shp$/i], frest: [20, /\.(csv|geo)?json$|\.csv$/i], fpack: [60, /\.json$/i] };
  document.addEventListener("change", (e) => {
    const t = e.target, rule = t && FILES[t.id]; if (!rule || !t.files || !t.files[0]) return;
    const f = t.files[0], bad = f.size > rule[0] * 1e6 ? `is larger than ${rule[0]} MB` : !rule[1].test(f.name) ? "is not a file type this button takes" : "";
    if (!bad) return;
    e.stopImmediatePropagation(); t.value = "";
    const msg = `“${f.name}” ${bad}. Nothing was loaded.`, box = $(t.id === "rrFile" ? "rrStat" : "bstat");
    if (box) { box.textContent = msg; box.hidden = false; } else console.warn(msg);
  }, true);

  /* ---------- 3. Entire city ---------- */
  const dsel = $("dist"), mb = $("mapbox"), NS = "http://www.w3.org/2000/svg";
  const csvg = document.createElementNS(NS, "svg");
  csvg.id = "v6city"; csvg.setAttribute("class", "v6city"); csvg.setAttribute("role", "img");
  csvg.setAttribute("aria-label", "All 59 community districts, every census block shaded by need tier");
  mb.prepend(csvg);
  mb.insertAdjacentHTML("beforeend", `<div class="v6czoom" id="v6czoom"><button type="button" data-cz="in" aria-label="Zoom in">+</button><button type="button" data-cz="out" aria-label="Zoom out">−</button><button type="button" data-cz="fit" aria-label="Whole city" title="Whole city">⤢</button></div><div class="v6ctip" id="v6ctip" hidden></div><div class="v6busy" id="v6busy" hidden>Drawing the city…</div>`);
  const CITY = { on: false, sig: "", ds: [], mode: "need", vb: null, vb0: null, html: {} };
  const _fill = window.fillDistricts;
  const addCityOpt = () => { if (!dsel.querySelector('option[value="city"]')) dsel.insertAdjacentHTML("afterbegin", `<option value="city">Entire city · all 59 districts</option>`); if (CITY.on) dsel.value = "city"; };
  window.fillDistricts = function () { _fill.apply(this, arguments); addCityOpt(); };
  addCityOpt();
  document.addEventListener("input", (e) => {
    if (e.target !== dsel) return;
    if (dsel.value === "city") { e.stopImmediatePropagation(); enterCity(); }
    else leaveCity();
  }, true);
  const sig = () => { try { return JSON.stringify([P(), st.on, st.ops, st.acc, st.water, st.season, st.site, st.flood, typeof RLIST !== "undefined" ? RLIST : ""]); } catch (e) { return String(Math.random()); } };
  function cityBuild() {
    const p = P(), ids = DATA.order.filter((k) => DATA.d[k] && /^[1-5]\d\d$/.test(k));
    const packs = ids.map((k) => prep(DATA.d[k]));
    const O = [packs.reduce((a, K) => a + K.o[0], 0) / packs.length, packs.reduce((a, K) => a + K.o[1], 0) / packs.length];
    const KX = 111320 * Math.cos((O[1] * Math.PI) / 180), KY = 110574;
    let x0 = 1e12, y0 = 1e12, x1 = -1e12, y1 = -1e12;
    CITY.ds = packs.map((K) => {
      const s = KX / K._kx, dx = (K.o[0] - O[0]) * KX, dy = (K.o[1] - O[1]) * KY, res = scoreAll(K, st, [], p);
      const byG = [[], [], [], [], [], []], byC = [[], [], []], dc = [0, 0, 0, 0, 0];
      let pop = 0, p1 = 0, p20 = 0, U = 0, U1 = 0, g45 = 0, best = -1;
      K.blocks.forEach((b, i) => {
        const r = res[i];
        byG[r.g].push(...b.g); byC[r.cls].push(...b.g);
        pop += b.pop; U += r.U || 0;
        if (r.cls < 2) { p1 += b.pop; U1 += r.U || 0; }
        if (r.walk <= 20) p20 += b.pop;
        if (r.g >= 4) g45++;
        if (r.g && r.drv >= 0) dc[r.drv]++;
        if (r.g && r.ok && (best < 0 || r.need > res[best].need)) best = i;
      });
      const nRest = allRest(K).filter((r) => r.t !== "User" && inDist(K, r) && isCounted(K, r)).length;
      const restPts = allRest(K).filter((r) => inDist(K, r) && isCounted(K, r)).map((r) => [r.x * s + dx, r.y + dy, r.n, r.t]);
      const B = K._B;
      x0 = Math.min(x0, B[0] * s + dx); x1 = Math.max(x1, B[2] * s + dx); y0 = Math.min(y0, B[1] + dy); y1 = Math.max(y1, B[3] + dy);
      return { id: K.id, name: K.name, K, s, dx, dy, byG, byC, pop, p1, p20, U, U1, g45, dc, nRest, restPts, far: pop - p1, best: best >= 0 ? { b: place(K.blocks[best]), g: res[best].g } : null, cx: ((B[0] + B[2]) / 2) * s + dx, cy: (B[1] + B[3]) / 2 + dy };
    });
    CITY.box = [x0, y0, x1, y1]; CITY.sig = sig(); CITY.html = {};
  }
  const tf = (d) => `translate(${d.dx.toFixed(1)} ${(-d.dy).toFixed(1)}) scale(${d.s.toFixed(5)} 1)`;
  const shareBin = (v) => (v < 0.1 ? 1 : v < 0.2 ? 2 : v < 0.3 ? 3 : v < 0.45 ? 4 : 5);
  function cityHtml(mode) {
    if (CITY.html[mode]) return CITY.html[mode];
    return (CITY.html[mode] = CITY.ds.map((d) => {
      const inner = mode === "access" ? d.byC.map((r, c) => (r.length ? `<path d="${pth(r)}" fill="${["var(--yes)", "var(--mid)", "var(--no)"][c]}"/>` : "")).join("")
        : d.byG.map((r, g) => (r.length ? `<path d="${pth(r)}" fill="var(--g${g})"/>` : "")).join("");
      return `<g class="v6cd" data-cd="${d.id}" transform="${tf(d)}">${inner}<path class="v6out" d="${pth(d.K.cd)}"/></g>`;
    }).join(""));
  }
  function cityFit() {
    const W = mb.clientWidth || 900, H = mb.clientHeight || 600, [x0, y0, x1, y1] = CITY.box, m = 600;
    let w = x1 - x0 + 2 * m, h = y1 - y0 + 2 * m;
    if (w / h < W / H) w = (h * W) / H; else h = (w * H) / W;
    CITY.vb0 = [(x0 + x1) / 2 - w / 2, -(y0 + y1) / 2 - h / 2, w, h];
    CITY.vb = CITY.vb0.slice();
    cityVB();
  }
  function cityVB() { csvg.setAttribute("viewBox", CITY.vb.map((v) => v.toFixed(1)).join(" ")); cityLabels(); }
  function cityLabels() {
    const g = $("v6cl"), gr = $("v6cr"); if (!g || !CITY.vb) return;
    const k = CITY.vb[2] / (mb.clientWidth || 900);
    let h = "";
    if (k >= 22) {
      const bc = {};
      CITY.ds.forEach((d) => (bc[d.id[0]] = bc[d.id[0]] || []).push(d));
      Object.entries(bc).forEach(([b, L]) => { const P0 = L.reduce((a, d) => a + d.pop, 0), x = L.reduce((a, d) => a + d.cx * d.pop, 0) / P0, y = L.reduce((a, d) => a + d.cy * d.pop, 0) / P0; h += `<text x="${x | 0}" y="${-y | 0}" font-size="${(15 * k) | 0}" stroke-width="${(4 * k) | 0}" class="v6lb">${BOROS[b]}</text>`; });
    } else CITY.ds.forEach((d) => { h += `<text x="${d.cx | 0}" y="${-d.cy | 0}" font-size="${(12 * k) | 0}" stroke-width="${(3.5 * k) | 0}" class="v6lb">${esc(d.name.split(" · ")[0])}</text>`; });
    g.innerHTML = h;
    gr.innerHTML = k < 8 ? CITY.ds.flatMap((d) => d.restPts.map((p) => `<rect x="${(p[0] - 4 * k) | 0}" y="${(-p[1] - 4 * k) | 0}" width="${(8 * k) | 0}" height="${(8 * k) | 0}" rx="${(1.5 * k) | 0}" class="v6cr"><title>${esc(p[2])}</title></rect>`)).join("") : "";
  }
  const RAG = (v, g, f) => (v >= g ? "good" : v >= f ? "fair" : "poor");
  const WORD = { good: "Good", fair: "Fair", poor: "Poor" }, MARK = { good: "✓", fair: "~", poor: "✕" };
  const tile = (v, label, g, f) => { const r = RAG(v, g, f); return `<div class="rag rag-${r}"><b>${v}%<span class="ragw"><i aria-hidden="true">${MARK[r]}</i> ${WORD[r]}</span></b><span>${label}</span></div>`; };
  function cityTotals() {
    const t = { pop: 0, p1: 0, p20: 0, U: 0, U1: 0, g45: 0, n: 0, dc: [0, 0, 0, 0, 0] };
    CITY.ds.forEach((d) => { ["pop", "p1", "p20", "U", "U1", "g45"].forEach((k) => (t[k] += d[k])); t.n += d.nRest; d.dc.forEach((v, i) => (t.dc[i] += v)); });
    return t;
  }
  function cityUI() {
    const t = cityTotals(), p = P(), T = p.T, far = t.pop - t.p1;
    $("stat").innerHTML = `${tile(pc(t.p1, t.pop), `residents within ${T} min`, 80, 60)}${tile(pc(t.U1, t.U), `on foot within ${T} min`, 80, 60)}${tile(pc(t.p20, t.pop), "everyone within 20 minutes", 99, 95)}<div class="unr"><b>${nf(t.pop / Math.max(1, t.n))}</b><span>residents per restroom · all of NYC</span></div><div class="unr"><b>${nf(t.g45)}</b><span>blocks in tier 4–5</span></div>`;
    const ranked = CITY.ds.slice().sort((a, b) => b.far - a.far), top3 = ranked.slice(0, 3).map((d) => `<a href="#" data-v6cd="${d.id}">${esc(d.name.split(" · ")[0])}</a>`).join(", ");
    const dsum = t.dc.reduce((a, b) => a + b, 0), di = t.dc.indexOf(Math.max(...t.dc));
    const boro = {}; CITY.ds.forEach((d) => { const b = d.id[0]; boro[b] = boro[b] || { far: 0, pop: 0 }; boro[b].far += d.far; boro[b].pop += d.pop; });
    const bw = Object.entries(boro).sort((a, b) => b[1].far / b[1].pop - a[1].far / a[1].pop)[0];
    const cc = typeof CCAL === "object" && CCAL && CCAL.best ? CCAL : null, cmp = cc ? (100 - cc.best.within_10_min).toFixed(1) + "%" : "24.6%", strict = cc && cc.strict ? (cc.strict.share * 100).toFixed(1) + "%" : "54.1%";
    const F = [
      [cmp, `of New Yorkers live more than a 10-minute walk from a public restroom on the City's own list, by FLUSHING's count. <b>The City counts 20.1%.</b>`],
      [strict, `are out of reach if only restrooms open today, <b>year-round and accessible</b> count.`],
      [(t.pop ? ((far / t.pop) * 100).toFixed(1) : "–") + "%", `(${nf(far)} residents) are beyond a ${T}-minute walk on this map's current settings (restrooms open now${st.ops && st.ops.Subway === false ? ", subway station restrooms off" : ""}${st.acc ? ", accessible only" : ""}). This is the first tile read the other way. The most are in ${top3}.`],
      [pc(bw[1].far, bw[1].pop) + "%", `of <b>${BOROS[bw[0]]}</b> residents are beyond the walk, the highest share of any borough.`],
      [pc(t.dc[di], dsum) + "%", `of blocks that need a restroom get their tier from <b>${DRV[di]}</b>.`],
    ];
    $("dsum").innerHTML = `<div class="v6city5"><h3>Entire city: five findings</h3><ol>${F.map(([n, s]) => `<li><b>${n}</b> ${s}</li>`).join("")}</ol><h3>Most residents out of reach</h3><ol class="v6rank">${ranked.slice(0, 10).map((d) => `<li><a href="#" data-v6cd="${d.id}">${esc(d.name.split(" · ")[0])}</a> <span>${esc(d.name.split(" · ")[1] || "")}</span> <b>${nf(d.far)}</b></li>`).join("")}</ol></div>`;
    $("detail").innerHTML = `<h3>Entire city</h3><p class="small" style="margin:0">Every block in the five boroughs, shaded by need tier. Hover a district for its numbers; click it, or pick it from the list, to open it. Lenses work once a district is open.</p>`;
    const sw = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
    $("legend").innerHTML = (CITY.mode === "access" ? `<b>Walk to an open restroom</b>${sw("var(--yes)", `up to ${T / 2} min`)}${sw("var(--mid)", `${T / 2}–${T} min`)}${sw("var(--no)", `more than ${T} min`)}` : `<b>Need tier</b>${sw("var(--g0)", "Served")}${sw("var(--g1)", "1 lowest")}${sw("var(--g2)", "2")}${sw("var(--g3)", "3")}${sw("var(--g4)", "4")}${sw("var(--g5)", "5 highest")}`) + `<span><span class="dot v6wc"></span>Open restroom (zoom in)</span>`;
    const lb = $("lensbar");
    if (lb && !lb.querySelector(".v6lensnote")) lb.insertAdjacentHTML("afterbegin", `<p class="v6lensnote">Lenses open once you pick a community district.</p>`);
  }
  function enterCity() {
    CITY.on = true;
    root.classList.add("v6cityon");
    dsel.value = "city";
    const lb = $("lensbar"); if (lb) { lb.setAttribute("aria-disabled", "true"); $$("select, button", lb).forEach((x) => (x.disabled = true)); }
    const draw = () => {
      if (CITY.sig !== sig()) cityBuild();
      csvg.innerHTML = `<rect class="v6cbg" x="-1e6" y="-1e6" width="2e6" height="2e6"/><g id="v6cg">${cityHtml(CITY.mode)}</g><g id="v6cr"></g><g id="v6cl"></g>`;
      cityFit();
      cityUI();
      $("v6busy").hidden = true;
    };
    if (CITY.sig !== sig()) { $("v6busy").hidden = false; setTimeout(draw, 30); } else draw();
  }
  function leaveCity() {
    if (!CITY.on) return;
    CITY.on = false;
    root.classList.remove("v6cityon");
    $("v6ctip").hidden = true;
    const lb = $("lensbar"); if (lb) { lb.removeAttribute("aria-disabled"); $$("select, button", lb).forEach((x) => (x.disabled = false)); const n = lb.querySelector(".v6lensnote"); if (n) n.remove(); }
    setTimeout(() => { try { fit(); render(); } catch (e) {} }, 0);
  }
  function openDistrict(k) {
    if (!DATA.d[k]) return;
    dsel.value = k;
    dsel.dispatchEvent(new Event("input", { bubbles: true }));
  }
  // the Need tier / Walk time buttons also work on the city map
  ["vNeed", "vAccess"].forEach((id) => { const b = $(id); if (b) b.addEventListener("click", () => { if (!CITY.on) return; CITY.mode = id === "vAccess" ? "access" : "need"; $("v6cg").innerHTML = cityHtml(CITY.mode); cityUI(); $("vAccess").setAttribute("aria-pressed", CITY.mode === "access"); $("vNeed").setAttribute("aria-pressed", CITY.mode !== "access"); }); });
  // pan, zoom, hover, click
  function czoom(f, px, py) {
    const r = csvg.getBoundingClientRect(), vb = CITY.vb; if (!vb) return;
    const fx = px == null ? 0.5 : (px - r.left) / r.width, fy = py == null ? 0.5 : (py - r.top) / r.height;
    const nw = Math.min(CITY.vb0[2] * 1.6, Math.max(600, vb[2] * f)), nh = vb[3] * (nw / vb[2]);
    CITY.vb = [vb[0] + (vb[2] - nw) * fx, vb[1] + (vb[3] - nh) * fy, nw, nh];
    cityVB();
  }
  $("v6czoom").addEventListener("click", (e) => { const b = e.target.closest("[data-cz]"); if (!b) return; if (b.dataset.cz === "fit") return cityFit(); czoom(b.dataset.cz === "in" ? 1 / 1.6 : 1.6); });
  csvg.addEventListener("wheel", (e) => { if (!CITY.on || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); czoom(e.deltaY > 0 ? 1.25 : 1 / 1.25, e.clientX, e.clientY); }, { passive: false });
  const ptrs = new Map();
  let drag = null, moved = false, pinch = null;
  csvg.addEventListener("pointerdown", (e) => {
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    moved = false;
    if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, vb: CITY.vb.slice() };
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), vb: CITY.vb.slice() }; drag = null; }
  });
  csvg.addEventListener("pointermove", (e) => {
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; CITY.vb = pinch.vb.slice(); czoom(pinch.d / Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); moved = true; return; }
    if (drag) {
      const r = csvg.getBoundingClientRect(), k = drag.vb[2] / r.width, dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      if (moved) { CITY.vb = [drag.vb[0] - dx * k, drag.vb[1] - dy * k, drag.vb[2], drag.vb[3]]; cityVB(); }
      return;
    }
    if (e.pointerType === "mouse") cityTip(e);
  });
  const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) drag = null; };
  csvg.addEventListener("pointerup", (e) => {
    const wasMoved = moved; up(e);
    if (wasMoved) return;
    const hit = document.elementFromPoint(e.clientX, e.clientY), g = hit && hit.closest && hit.closest(".v6cd");
    if (!g) return;
    if (e.pointerType !== "mouse" && $("v6ctip").dataset.cd !== g.dataset.cd) return cityTip(e, true, g);
    openDistrict(g.dataset.cd);
  });
  csvg.addEventListener("pointercancel", up);
  csvg.addEventListener("pointerleave", () => { if (!ptrs.size) $("v6ctip").hidden = true; });
  function cityTip(e, tap, g0) {
    const tip = $("v6ctip"), g = g0 || (e.target.closest && e.target.closest(".v6cd"));
    if (!g) { tip.hidden = true; tip.dataset.cd = ""; return; }
    const d = CITY.ds.find((x) => x.id === g.dataset.cd); if (!d) return;
    const nm = d.name.split(" · "), r = mb.getBoundingClientRect();
    tip.innerHTML = `<b>${esc(nm[0])}</b>${nm[1] ? `<span>${esc(nm[1])}</span>` : ""}<span><b>${pc(d.far, d.pop)}%</b> of residents beyond a ${P().T}-min walk</span><span>${nf(d.g45)} blocks in tier 4–5</span><em>${tap ? "Tap again to open" : "Click to open"}</em>`;
    tip.dataset.cd = d.id; tip.hidden = false;
    tip.style.left = Math.min(r.width - 240, Math.max(8, e.clientX - r.left + 14)) + "px";
    tip.style.top = Math.min(r.height - 110, Math.max(8, e.clientY - r.top + 14)) + "px";
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("[data-v6cd]");
    if (!a) return;
    e.preventDefault();
    if ((location.hash || "#map") !== "#map") { location.hash = "map"; }
    openDistrict(a.dataset.v6cd);
  });
  window.addEventListener("resize", () => { if (CITY.on && CITY.box) setTimeout(cityFit, 200); });
  const _goLL = window.goLL;
  window.goLL = function () { if (CITY.on) { CITY.on = false; root.classList.remove("v6cityon"); leaveCityQuiet(); } if (!ME.want) ME.did = null; _goLL.apply(this, arguments); setTimeout(() => { nearMsg(arguments[2] || "you"); meAfter(); }, 0); };
  function leaveCityQuiet() { const lb = $("lensbar"); if (lb) { lb.removeAttribute("aria-disabled"); $$("select, button", lb).forEach((x) => (x.disabled = false)); const n = lb.querySelector(".v6lensnote"); if (n) n.remove(); } }

  /* ---------- 4. nearest restroom, with a link to it on the map ---------- */
  function nearestOf(K, b) {
    const R = counted(K, st, st.picks), r = calc(K, b, R, P(), st);
    if (!isFinite(r.walk) || !r.nm) return null;
    let best = null, bd = 1e12;
    R.forEach((x) => { if (x.n !== r.nm) return; const d = Math.hypot(x.x - b.c[0], x.y - b.c[1]); if (d < bd) { bd = d; best = x; } });
    return best ? { r: best, walk: r.walk } : null;
  }
  function showRest(k) {
    const r = counted(D, st, st.picks).concat(allRest(D)).find((x) => x._k === k); if (!r) return;
    if (allRest(D).some((x) => x._k === k)) st.selR = k;
    const sb = st.sel != null ? D.blocks[st.sel] : null;
    let cx = r.x, cy = -r.y, W = Math.min(VB0[2], Math.max(vb[2], 900));
    if (sb) { cx = (r.x + sb.c[0]) / 2; cy = -(r.y + sb.c[1]) / 2; W = Math.min(VB0[2], Math.max(900, Math.abs(r.x - sb.c[0]) * 2.6, Math.abs(r.y - sb.c[1]) * 2.6 * (vb[2] / vb[3]))); }
    const H = (W * vb[3]) / vb[2];
    vb = [cx - W / 2, cy - H / 2, W, H];
    setVB();
    render();
    const sk = scale(), ring = el("circle", { cx: r.x, cy: -r.y, r: 16 * sk, class: "v6pulse", "stroke-width": 3 * sk });
    (gP || svg).appendChild(ring);
    setTimeout(() => ring.remove(), 2600);
    allow(600);
    mb.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  document.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest("[data-v6r]"); if (!a) return; e.preventDefault(); showRest(a.dataset.v6r); });
  const nearLink = (n) => ` <a href="#" class="v6go" data-v6r="${esc(n.r._k)}">Show it on the map →</a>`;
  function nearDecorate() {
    if (!D || st.sel == null || CITY.on) return;
    const n = nearestOf(D, D.blocks[st.sel]); if (!n) return;
    $$("#side b, #side th, #side td").forEach((x) => {
      if (!/^Nearest restroom:?$/.test(x.textContent.trim())) return;
      const host = x.tagName === "B" ? x.parentElement : x.nextElementSibling;
      if (host && !host.querySelector(".v6go")) host.insertAdjacentHTML("beforeend", nearLink(n));
    });
  }
  const ME = { want: false, key: null, did: null, at: null };
  function meFind() {
    const m = $("qmsg");
    if (!navigator.geolocation) { if (m) m.textContent = "This browser cannot share its location. Search an address instead."; return; }
    if (m) m.textContent = "Finding you…";
    navigator.geolocation.getCurrentPosition(
      (pos) => { ME.want = true; ME.ll = [pos.coords.longitude, pos.coords.latitude]; goLL(pos.coords.longitude, pos.coords.latitude, "you"); },
      () => { if (m) m.textContent = "Location was not shared. Search an address instead."; },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }
  window.v6meFind = meFind;
  if (qme) qme.onclick = (e) => { e.preventDefault(); meFind(); };
  function meAfter() {
    if (!ME.want || !D || st.sel == null) return;
    ME.want = false;
    const n = nearestOf(D, D.blocks[st.sel]); if (!n) return;
    ME.key = n.r._k; ME.did = D.id; ME.at = ME.ll ? toXY(D, ME.ll[0], ME.ll[1]) : D.blocks[st.sel].c;
    if (ls.id !== "siting") setLens("siting");
    showRest(n.r._k);
  }
  function nearMsg(label) {
    if (!D || st.sel == null) return;
    const n = nearestOf(D, D.blocks[st.sel]), m = $("qmsg"); if (!m) return;
    m.innerHTML = n ? `Nearest open restroom to <b>${esc(label)}</b>: <b>${esc(n.r.n)}</b>, about ${Math.max(1, Math.round(n.walk))} min walk.${nearLink(n)}` : `No open restroom within reach of ${esc(label)}.`;
  }

  /* ---------- 5. map: restroom sign, fade outside, lens clutter off, layers clipped ---------- */
  const ctxOn = () => lsG("v6-ctx") === "1";
  const lay = document.querySelector("#laydd .laylist") || document.querySelector("#laydd > div");
  if (lay && !$("v6ctx")) {
    lay.insertAdjacentHTML("beforeend", `<label><input type="checkbox" id="v6ctx" ${ctxOn() ? "checked" : ""}>Stations, drop-in centres and park names in lenses</label>`);
    $("v6ctx").addEventListener("input", (e) => { lsS("v6-ctx", e.target.checked ? "1" : "0"); clean(); });
  }
  const clean = () => root.classList.toggle("v6clean", typeof ls === "object" && ls.id !== "siting" && !ctxOn());
  const _markers = window.markers;
  window.markers = function () {
    _markers.apply(this, arguments);
    try {
      const k = scale();
      $$("rect", gM).forEach((m) => { if (m.getAttribute("stroke") === "var(--accent)") m.classList.add("v6stn"); });
      $$("path", gM).forEach((m) => { if (m.getAttribute("stroke") === "var(--dropin)") m.classList.add("v6dc"); });
      $$("circle.mk", gM).forEach((m) => {
        const r = allRest(D).find((x) => x._k === m.dataset.r); if (!r) return;
        if (!inDist(D, r)) m.setAttribute("opacity", 0.35);
        if (ls.id === "coverage" && r.t === "Subway" && !isCounted(D, r)) { m.remove(); return; }
        const fill = m.getAttribute("fill");
        if (fill !== "var(--ink)" && fill !== "var(--throne)") return;
        const s = (r._k === st.selR ? 8.5 : 6.5) * k, g = el("g", { class: "v6mk", "pointer-events": "none", opacity: m.getAttribute("opacity") || 1 });
        g.appendChild(el("rect", { x: r.x - s, y: -r.y - s, width: 2 * s, height: 2 * s, rx: 2.2 * k, fill: fill === "var(--throne)" ? "var(--throne)" : "var(--wc)", stroke: "#fff", "stroke-width": 1.6 * k }));
        g.appendChild(el("path", { d: `M${r.x - 2.6 * k} ${-r.y - 3.6 * k}h${5.2 * k}v${2 * k}h${-5.2 * k}z M${r.x - 3.4 * k} ${-r.y - 0.9 * k}h${6.8 * k}a${3.4 * k} ${3.2 * k} 0 0 1 ${-6.8 * k} 0z M${r.x - 1.3 * k} ${-r.y + 2.2 * k}h${2.6 * k}v${1.9 * k}h${-2.6 * k}z`, fill: "#fff" }));
        m.setAttribute("fill-opacity", 0); m.setAttribute("stroke-opacity", 0);
        m.after(g);
      });
      // the restroom found by "Nearest restroom to me": a ring that stays, and where you are
      if (ME.did === D.id && ME.key) {
        const r = allRest(D).find((x) => x._k === ME.key);
        if (r) gM.appendChild(el("circle", { cx: r.x, cy: -r.y, r: 15 * k, class: "v6ring", "stroke-width": 3.2 * k, "pointer-events": "none" }));
        if (ME.at) { gM.appendChild(el("circle", { cx: ME.at[0], cy: -ME.at[1], r: 7 * k, class: "v6you", "stroke-width": 2.6 * k, "pointer-events": "none" })); }
      }
    } catch (e) { console.error(e); }
  };
  // one closed symbol everywhere: a red square with a white cross
  const xMark = (x, y, k, title) => {
    const R = 7 * k, g = el("g", { class: "v6x" });
    g.appendChild(el("rect", { x: x - R, y: y - R, width: 2 * R, height: 2 * R, rx: 2 * k, fill: "var(--cv-out, #c0392b)", stroke: "#fff", "stroke-width": 1.5 * k }));
    g.appendChild(el("path", { d: `M${x - R * 0.55} ${y - R * 0.55}L${x + R * 0.55} ${y + R * 0.55}M${x + R * 0.55} ${y - R * 0.55}L${x - R * 0.55} ${y + R * 0.55}`, stroke: "#fff", "stroke-width": 2 * k }));
    if (title) { const t = el("title", {}); t.textContent = title; g.appendChild(t); }
    return g;
  };
  const _v5Overlay = window.v5Overlay;
  window.v5Overlay = function (k) {
    _v5Overlay.apply(this, arguments);
    try {
      $$("path", gX).forEach((p) => { if (p.getAttribute("stroke") === "var(--no)" && p.getAttribute("fill") == null) p.remove(); });
      (LR.closed ? LR.closed.rows : []).forEach((r) => gX.appendChild(xMark(r.x, -r.y, k, r.n + ": " + (r.st || "closed"))));
    } catch (e) { console.error(e); }
  };
  const ZT = [["Commercial", "#3d6fb6", (z) => z & 4], ["Residential with a commercial overlay", "#9a7ad1", (z) => z & 2], ["Residential", "#e2b84a", (z) => z & 1], ["Manufacturing", "#8d8d8d", (z) => z & 8]];
  const zType = (z) => ZT.findIndex((t) => t[2](z || 0));
  ls.zcol = lsG("v6-zcol") || "type";
  ls.zbid = lsG("v6-zbid") !== "0";
  const _lensFill = window.lensFill;
  window.lensFill = function (i, r) {
    if (ls.id === "zoning" && ls.zcol === "type" && st.view === "need" && !st.on.F) { const X = LX(); const t = X ? zType(X.z[i]) : -1; return t >= 0 ? { f: ZT[t][1], o: r.g >= 3 ? 1 : 0.55 } : { f: "var(--g0)", o: 0.4 }; }
    return _lensFill.apply(this, arguments);
  };
  let clipKey = "";
  const clipTo = (id, rings) => {
    let defs = svg.querySelector("defs"); if (!defs) { defs = el("defs", {}); svg.prepend(defs); }
    const old = svg.querySelector("#" + id); if (old) old.remove();
    const cp = el("clipPath", { id }); cp.appendChild(el("path", { d: pth(rings) })); defs.appendChild(cp);
  };
  const _lensOverlay = window.lensOverlay;
  window.lensOverlay = function () {
    _lensOverlay.apply(this, arguments);
    try {
      if (!gX || !D) return;
      if (clipKey !== D.id) {
        clipTo("v6clip", D.cd);
        clipTo("v6land", D.blocks.flatMap((b) => b.g));
        if (!svg.querySelector("#v6hd")) { const pat = el("pattern", { id: "v6hd", width: 8, height: 8, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }); pat.appendChild(el("line", { x1: 0, y1: 0, x2: 0, y2: 8, stroke: "#5b3a8a", "stroke-width": 3 })); svg.querySelector("defs").appendChild(pat); }
        clipKey = D.id;
      }
      gX.setAttribute("clip-path", ls.id === "zoning" ? "url(#v6land)" : "url(#v6clip)");
      let gV6 = svg.querySelector("#v6top"); if (!gV6) { gV6 = el("g", { id: "v6top", "pointer-events": "none" }); } svg.appendChild(gV6); gV6.innerHTML = "";
      const k = scale(), X = LX();
      if (ls.id === "coverage") {
        // subway restrooms: drawn as restrooms only when counted, with the station's name on hover
        $$("rect", gX).forEach((m) => { if (m.getAttribute("stroke") === "var(--sub)") m.remove(); });
        const o = strictO();
        (D._sub || []).forEach((r) => {
          if (!isCounted(D, r)) return;
          let c = "ok"; try { c = condOf(D, r, o); } catch (e) {}
          if (c === "out") return gX.appendChild(xMark(r.x, -r.y, k, r.n));
          const m = el("circle", { cx: r.x, cy: -r.y, r: 6 * k, fill: c === "limited" ? "var(--cv-lim)" : "var(--cv-ok)", stroke: "var(--panel)", "stroke-width": 1.5 * k });
          const t = el("title", {}); t.textContent = "Subway: " + r.n; m.appendChild(t); gX.appendChild(m);
        });
      }
      if (ls.id === "zoning" && X) {
        // BIDs: a thin line and one label each, or off
        $$("path, text", gX).forEach((n) => { if (n.getAttribute("stroke") === "var(--bid)" || n.classList.contains("bidl")) n.remove(); });
        if (ls.zbid) X.bids.forEach((bd) => {
          gX.appendChild(el("path", { d: pth(bd.g), fill: "none", stroke: "var(--bid)", "stroke-width": 1.3 * k, "stroke-dasharray": `${4 * k} ${3 * k}`, "fill-rule": "evenodd" }));
          if (!(D.cd || []).some((ring) => Geo.inRing(bd.c[0], bd.c[1], ring))) return;
          const t = el("text", { x: bd.c[0], y: -bd.c[1], class: "lb v6bidl", "font-size": 10.5 * k, "text-anchor": "middle", "dominant-baseline": "central", "stroke-width": 3 * k });
          t.textContent = bd.n.replace(/ (Business Improvement District|BID|District Management Association|Partnership)$/i, "");
          gV6.appendChild(t);
        });
      }
      if (ls.id === "landmarks" && X) {
        D.blocks.forEach((b, i) => {
          if (X.hd[i] >= 0) gX.appendChild(el("path", { d: pth(b.g), fill: "url(#v6hd)", "fill-opacity": 0.55, "pointer-events": "none" }));
          if (X.sp[i] >= 0) gX.appendChild(el("path", { d: pth(b.g), fill: "#0b6e4f", "fill-opacity": 0.16, "pointer-events": "none" }));
        });
        D.blocks.forEach((b, i) => { if (X.lm[i] > 0) { const R = 3.6 * k, x = b.c[0], y = -b.c[1]; gX.appendChild(el("path", { d: `M${x} ${y - R}L${x + R} ${y}L${x} ${y + R}L${x - R} ${y}Z`, fill: "#b8860b", stroke: "#fff", "stroke-width": 1.2 * k, "pointer-events": "none" })); } });
      }
    } catch (e) { console.error(e); }
  };
  const _load = window.load;
  window.load = function () { clipKey = ""; return _load.apply(this, arguments); };
  // legend wording and symbols
  function legendFix6() {
    const lg = $("legend"); if (!lg || CITY.on) return;
    $$("span", lg).forEach((sp) => {
      const t = sp.textContent.trim();
      if (/^Counted restroom$/.test(t)) { const d = sp.querySelector(".dot"); if (d) { d.className = "dot v6wc"; d.removeAttribute("style"); } }
      if (/^Subway station$|Homeless drop-in|^Drop-in centre/.test(t)) sp.classList.add("v6ctxl");
      if (/^Subway restroom$|^Subway station restroom/.test(t) && ls.id === "coverage") sp.remove();
      if (ls.id === "food" && /^Food establishment$/.test(t)) sp.outerHTML = Object.values(KIND).map((v) => `<span><i style="background:${v[1]};${v[2] === "c" ? "border-radius:50%" : ""}"></i>${v[0]}</span>`).join("");
      if (ls.id === "food" && /food place within 100 m/.test(t)) { const i = sp.querySelector("i"); sp.textContent = "Tier 4–5 gap, a place within 100 m"; if (i) sp.prepend(i); }
      if (/^Closed or out of service$|closed restroom$/i.test(t)) sp.innerHTML = `<span class="v6xs" aria-hidden="true">✕</span>Closed or out of service`;
      if (/served on paper only/i.test(t)) { const i = sp.querySelector("i"); sp.textContent = "Nearest restroom fails the rule"; if (i) sp.prepend(i); }
    });
    if (ls.id === "health") {
      const first = lg.querySelector("b");
      if (first && /^Need tier/.test(first.textContent)) { let cur = first; const rm = []; while (cur && !/Counted restroom/.test(cur.textContent)) { rm.push(cur); cur = cur.nextElementSibling; } rm.forEach((x) => x.remove()); }
    }
    if (ls.id === "zoning") {
      const b = lg.querySelector("b"), hd = `<b style="color:var(--ink)">Zoning${ls.zbid ? " & BIDs" : ""}</b>` + (ls.zcol === "type" ? ZT.map((z) => `<span><i style="background:${z[1]}"></i>${z[0]}</span>`).join("") + `<span>Paler: tier 1–2 or served</span>` : `<span>Faded blocks do not match the filter in the panel</span>`) + (ls.zbid ? `<span><i style="background:transparent;border:2px dashed var(--bid)"></i>BID boundary</span>` : "");
      const box = lg.querySelector(".v51key, .lkey") || lg;
      const firstLens = [...lg.querySelectorAll("b")].find((x) => /Zoning/.test(x.textContent));
      if (firstLens) { let n = firstLens; const parent = n.parentElement; const rm = []; let cur = n; while (cur) { rm.push(cur); cur = cur.nextElementSibling; if (cur && cur.tagName === "B") break; } rm.forEach((x) => x.remove()); parent.insertAdjacentHTML("beforeend", hd); }
    }
    if (ls.id === "landmarks") {
      const firstLens = [...lg.querySelectorAll("b")].find((x) => /Landmarks/.test(x.textContent));
      if (firstLens) { const parent = firstLens.parentElement; let cur = firstLens; const rm = []; while (cur) { rm.push(cur); cur = cur.nextElementSibling; if (cur && cur.tagName === "B") break; } rm.forEach((x) => x.remove()); parent.insertAdjacentHTML("beforeend", `<b style="color:var(--ink)">Landmarks & special districts</b><span><i style="background:repeating-linear-gradient(45deg,#5b3a8a 0 2px,transparent 2px 5px)"></i>Historic district</span><span><span class="v6dia"></span>Landmark lot on the block</span><span><i style="background:rgb(11 110 79 / 0.3)"></i>Special purpose district</span><span>Faded: none of these</span>`); }
    }
  }
  // tile wording: what the second number means
  // 6i: the NYC figure is counted live, on the same settings and the same rule as the district figure and the city view
  function nycRatio() {
    let n = 0, pop = 0;
    DATA.order.forEach((k) => { if (!DATA.d[k]) return; const K = prep(DATA.d[k]); n += allRest(K).filter((r) => r.t !== "User" && inDist(K, r) && isCounted(K, r)).length; K.blocks.forEach((b) => (pop += b.pop)); });
    return n ? pop / n : null;
  }
  window.V6nycRatio = nycRatio;
  function ratioFix() {
    const tl = document.querySelector("#stat .v54ratio"), r = tl && tl.querySelector("span"); if (!r || CITY.on) return;
    let v = null; try { v = nycRatio(); } catch (e) {}
    const city = v ? nf(v) : (r.textContent.match(/city ([\d,]+)/) || [])[1];
    r.textContent = "residents per restroom" + (city ? " · NYC " + city : "");
    if (v && tl.title) tl.title = tl.title.replace(/Citywide: about [\d,–]+ residents/, "Citywide: about " + nf(v) + " residents");
  }

  /* ---------- 6. lens panels ---------- */
  function sentences(t, n) { const m = t.match(/[^.!?]+[.!?]+(\s|$)/g); if (!m || m.length <= n) return [t, ""]; return [m.slice(0, n).join(""), m.slice(n).join("")]; }
  function condense() {
    const box = $("lens"); if (!box || box.hidden || box.querySelector(".v6more")) return;
    const keepFirst = [...box.children].find((n) => n.tagName === "P" && !n.classList.contains("small") && !n.classList.contains("lensq") && n.textContent.trim().length > 40);
    const extra = [...box.children].filter((n) => (n.tagName === "P" || n.tagName === "BLOCKQUOTE" || /note|aside/.test(n.className)) && n !== keepFirst && !n.classList.contains("lensq") && !n.classList.contains("v6rule") && !n.querySelector("button, input, select"));
    if (keepFirst) { const [a, b] = sentences(keepFirst.innerHTML, 3); if (b) { keepFirst.innerHTML = a; const p = document.createElement("p"); p.innerHTML = b; extra.unshift(p); } }
    { const tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (/served on paper only/i.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/\(?"?served on paper only"?\)?/gi, ls.id === "coverage" ? "near a restroom that fails the rule" : ""); if (/Zoning routes/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/Zoning routes/g, "Zoning requirements"); } }
    $$("details > summary", box).forEach((sm) => { if (/^Show details$/i.test(sm.textContent.trim())) sm.textContent = "More detail"; });
    if (ls.id === "coverage") $$("p", box).forEach((p) => { p.innerHTML = p.innerHTML.replace(/are served only on paper: their nearest restroom fails the rule below\./, "have an open restroom nearby that fails the rule.").replace(/served on paper only/g, "near a restroom that fails the rule"); });
    if (ls.id === "coverage" && !box.querySelector(".v6rule")) {
      $$("p", box).forEach((p) => { if (/^The rule counts only/.test(p.textContent.trim())) p.remove(); });
      const on = $$("input[type=checkbox]:checked", box).map((c) => c.parentElement.textContent.trim().replace(/ only$/, "").toLowerCase()).filter((t) => !/subway/.test(t));
      const h = box.querySelector(".lensq") || box.querySelector("h3");
      h.insertAdjacentHTML("afterend", `<p class="v6rule"><b>The rule:</b> a restroom counts only if it is operating${on.length ? ", " + on.join(", ") : ""}. Change the ticks below to make it stricter or looser.</p>`);
    }
    if (ls.id === "zoning" && !box.querySelector(".v6zctl")) {
      const h = box.querySelector(".lensq") || box.querySelector("h3");
      h.insertAdjacentHTML("afterend", `<div class="v6zctl"><label>Colour blocks by <select id="v6zcol"><option value="type">Zoning type</option><option value="tier">Need tier (filter below)</option></select></label><label><input type="checkbox" id="v6zbid" ${ls.zbid ? "checked" : ""}> Show BID boundaries</label></div>`);
      $("v6zcol").value = ls.zcol;
      $("v6zcol").onchange = (e) => { ls.zcol = e.target.value; lsS("v6-zcol", ls.zcol); render(); };
      $("v6zbid").onchange = (e) => { ls.zbid = e.target.checked; lsS("v6-zbid", ls.zbid ? "1" : "0"); render(); };
    }
    if (extra.length) {
      const last = [...box.children].reverse().find((n) => n.matches("details"));
      if (last) { const sm = last.querySelector("summary"); extra.reverse().forEach((n) => sm.after(n)); last.classList.add("v6more"); sm.textContent = "More detail"; }
      else { const d = document.createElement("details"); d.className = "v6more"; d.innerHTML = `<summary>More detail</summary>`; box.appendChild(d); extra.forEach((n) => d.appendChild(n)); }
    }
    // one fold per panel: a second "Show details" joins the first
    const folds = [...box.children].filter((n) => n.matches("details"));
    if (folds.length > 1) { const a = folds[0]; folds.slice(1).forEach((f) => { [...f.childNodes].forEach((c) => { if (!(c.tagName === "SUMMARY")) a.appendChild(c); }); f.remove(); }); a.querySelector("summary").textContent = "More detail"; a.classList.add("v6more"); }
  }
  function closedEmpty() {
    if (ls.id !== "closed" || !D) return;
    const em = document.querySelector("#mapbox .v54empty"); if (!em || em.dataset.v6) return;
    em.dataset.v6 = 1;
    em.innerHTML = `<b>No closed or planned restroom inside ${esc(D.name.split(" · ")[0])}.</b> <span>Every listed restroom here is open. Anything past the dashed line belongs to a neighbouring district.</span>`;
  }
  const _lensPanel = window.lensPanel;
  window.lensPanel = function () { _lensPanel.apply(this, arguments); try { condense(); } catch (e) { console.error(e); } };

  /* ---------- 7. informal restrooms ---------- */
  const KIND = { rest: ["Restaurants", "#b0466e", "c"], cafe: ["Cafés and bakeries", "#8a5a2b", "c"], bar: ["Bars and pubs", "#6a3d9a", "c"], mall: ["Shopping centres and big stores", "#1f6fb2", "s"], pops: ["Indoor public spaces (POPS)", "#2f7d4f", "s"] };
  const CAFE = /^(Coffee\/Tea|Bakery Products\/Desserts|Donuts|Bagels\/Pretzels|Juice, Smoothies, Fruit Salads|Frozen Desserts|Pancakes\/Waffles)$/i;
  const BAR = /\b(bar|pub|tavern|saloon|lounge|taproom|tap room|brewery|brewing|beer|biergarten|wine bar|ale house|alehouse)\b/i;
  const MALLC = { K3: "Department store", K6: "Shopping centre", K8: "Big-box store" };
  const INDOOR = /covered|enclosed|interior|galleria|lobby|atrium|concourse|cellar|basement|glass-enclosed|shopping|indoor/i;
  const V6K = new Set((() => { try { const a = JSON.parse(lsG("v6-kinds") || "null"); return Array.isArray(a) ? a.filter((k) => KIND[k]) : null; } catch (e) { return null; } })() || Object.keys(KIND));
  const tc = (s) => String(s || "").toLowerCase().replace(/(^|[\s\-\/(&.])([a-z])/g, (m, a, c) => a + c.toUpperCase());
  window.fdLoad = async function (K) {
    const id = K.id, bx = llBox(K);
    V5C.fd[id] = { busy: true };
    const stat = $("v5cStat"); if (stat) stat.textContent = "Loading places from NYC Open Data…";
    const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error("NYC Open Data answered " + r.status); return r.json(); };
    const all = [], errs = [], inBox = (lo, la) => lo >= bx.w && lo <= bx.e && la >= bx.s && la <= bx.n;
    try {
      const q = `$select=camis,dba,cuisine_description,building,street,zipcode,latitude,longitude&$group=camis,dba,cuisine_description,building,street,zipcode,latitude,longitude&$where=${encodeURIComponent(`within_box(location, ${bx.n}, ${bx.w}, ${bx.s}, ${bx.e})`)}&$limit=50000`;
      const rows = await get(OD5 + "43nn-pn8j.json?" + q), seen = new Set();
      rows.forEach((r) => {
        if (!(+r.latitude) || seen.has(r.camis)) return; seen.add(r.camis);
        const [x, y] = toXY(K, +r.longitude, +r.latitude);
        all.push({ n: tc(r.dba), c: r.cuisine_description, a: [r.building, tc(r.street)].filter(Boolean).join(" ") + (r.zipcode ? ", " + r.zipcode : ""), kind: BAR.test(r.dba || "") ? "bar" : CAFE.test(r.cuisine_description || "") ? "cafe" : "rest", x, y });
      });
    } catch (e) { errs.push("restaurants: " + e.message); }
    try {
      const q = `$select=address,ownername,bldgclass,latitude,longitude&$where=${encodeURIComponent(`cd='${id}' AND bldgclass in('K3','K6','K8') AND latitude IS NOT NULL`)}&$limit=2000`;
      (await get(OD5 + "64uk-42ks.json?" + q)).forEach((r) => { if (!(+r.latitude)) return; const [x, y] = toXY(K, +r.longitude, +r.latitude); all.push({ n: MALLC[r.bldgclass] || "Shopping centre", c: tc(r.ownername), a: tc(r.address), kind: "mall", x, y }); });
    } catch (e) { errs.push("shopping centres: " + e.message); }
    try {
      (await get(OD5 + "rvih-nhyn.json?$select=building_name,building_address_with_zip,public_space_type,hour_of_access_required,latitude,longitude&$limit=2000")).forEach((r) => {
        if (!(+r.latitude) || !inBox(+r.longitude, +r.latitude) || !INDOOR.test(r.public_space_type || "")) return;
        const [x, y] = toXY(K, +r.longitude, +r.latitude);
        all.push({ n: r.building_name || "Indoor public space", c: (r.public_space_type || "").replace(/;/g, ",") + (r.hour_of_access_required ? " · " + r.hour_of_access_required : ""), a: r.building_address_with_zip || "", kind: "pops", x, y });
      });
    } catch (e) { errs.push("indoor public spaces: " + e.message); }
    V5C.fd[id] = !all.length && errs.length ? { err: errs.join("; ") } : { asOf: new Date().toISOString().slice(0, 10), all, rows: all.filter((r) => V6K.has(r.kind)), errs };
    if (D && D.id === id) render();
  };
  window.panelFood = function (box, X, p) {
    const F = V5C.fd[D.id], nm = esc(D.name.split(" · ")[0]);
    const btn = `<div class="btnrow"><button class="btn" id="fdLoadB">${F && !F.busy ? "Reload" : "Load"} places from NYC Open Data</button></div><p class="small" id="v5cStat">${F && F.busy ? "Loading places from NYC Open Data…" : ""}</p>`;
    if (!F) { setTimeout(() => { if (ls.id === "food" && D && !V5C.fd[D.id]) fdLoad(D); }, 0); }
    if (!F || F.busy || F.err) {
      box.innerHTML = `<h3>Informal restrooms · ${nm}</h3><p>Places where people often ask to use a restroom. None is a public restroom under Local Law 58, so none changes a tier.</p>${btn}${F && F.err ? `<p class="small" style="color:var(--no)">Could not load: ${esc(F.err)}</p>` : ""}`;
      $("fdLoadB").onclick = () => fdLoad(D);
      return;
    }
    F.rows = F.all.filter((r) => V6K.has(r.kind));
    const z = fdPrep(D, p), cnt = {}; F.all.forEach((r) => (cnt[r.kind] = (cnt[r.kind] || 0) + 1));
    const lead = z.gapNone + z.gapSome ? `<b>${z.gapNone}</b> of the ${z.gapNone + z.gapSome} tier 4–5 blocks beyond a ${p.T}-minute walk have none of these places within 100 m (shaded darkest).`
      : `No block here is both tier 4–5 and beyond a ${p.T}-minute walk, so no block is shaded. The ${nf(F.rows.length)} places ticked below are shown as dots.`;
    box.innerHTML = `<h3>Informal restrooms · ${nm}</h3><p>${lead} Hover or tap a dot for its name and address.</p>
<div class="v6kinds">${Object.entries(KIND).map(([k, v]) => `<label><input type="checkbox" data-v6k="${k}" ${V6K.has(k) ? "checked" : ""}><i class="${v[2]}" style="background:${v[1]}"></i>${v[0]} <b>${(cnt[k] || 0).toLocaleString()}</b></label>`).join("")}</div>
<details class="v6more"><summary>More detail</summary><p class="small">If every place ticked let anyone in, residents beyond a ${p.T}-minute walk would go from ${n0(z.now)} to ${n0(z.ifc)}. Restaurants, cafés and bars: Health Department inspections (bars are those named as bars or pubs). Shopping centres: MapPLUTO building classes K3, K6 and K8. Indoor public spaces: City Planning's POPS list, covered and indoor types only. Restaurants with 20 or more seats built after 1977 must have a customer restroom (311). Loaded ${dmy(F.asOf)}.${F.errs && F.errs.length ? ` Not loaded: ${esc(F.errs.join("; "))}.` : ""}</p></details>${btn}`;
    $("fdLoadB").onclick = () => fdLoad(D);
    box.querySelectorAll("[data-v6k]").forEach((c) => (c.onchange = () => { c.checked ? V6K.add(c.dataset.v6k) : V6K.delete(c.dataset.v6k); lsS("v6-kinds", JSON.stringify([...V6K])); render(); }));
  };
  const _v5cOverlay = window.v5cOverlay;
  window.v5cOverlay = function (k) {
    if (ls.id !== "food") return _v5cOverlay.apply(this, arguments);
    const F = V5C.fd[D.id]; if (!F || !F.rows) return;
    F.rows.forEach((f, i) => {
      const K2 = KIND[f.kind || "rest"], R = (K2[2] === "s" ? 3.8 : 3.2) * k * (COARSE() ? 0.72 : 1);
      const m = K2[2] === "s" ? el("rect", { x: f.x - R, y: -f.y - R, width: 2 * R, height: 2 * R, fill: K2[1], stroke: "#fff", "stroke-width": 0.9 * k }) : el("circle", { cx: f.x, cy: -f.y, r: R, fill: K2[1], stroke: "#fff", "stroke-width": 0.8 * k });
      m.setAttribute("pointer-events", "visiblePainted"); m.dataset.v6fd = i; gX.appendChild(m);
    });
  };
  const ftip = document.createElement("div"); ftip.className = "v6ftip"; ftip.hidden = true; mb.appendChild(ftip);
  const showF = (e) => {
    const m = e.target.closest && e.target.closest("[data-v6fd]");
    if (!m || ls.id !== "food") { ftip.hidden = true; return; }
    const F = V5C.fd[D.id], f = F && F.rows && F.rows[+m.dataset.v6fd]; if (!f) return;
    ftip.innerHTML = `<b>${esc(f.n)}</b>${f.a ? `<span>${esc(f.a)}</span>` : ""}<em>${esc(KIND[f.kind || "rest"][0].replace(/s$/, ""))}${f.c ? " · " + esc(f.c) : ""}</em>`;
    const r = mb.getBoundingClientRect();
    ftip.style.left = Math.min(r.width - 250, Math.max(6, e.clientX - r.left + 12)) + "px";
    ftip.style.top = Math.min(r.height - 90, Math.max(6, e.clientY - r.top + 12)) + "px";
    ftip.hidden = false;
  };
  svg.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") showF(e); });
  svg.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") showF(e); });
  svg.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") ftip.hidden = true; }); // on a phone, lifting the finger is a "leave": keep the name up until the next tap

  /* ---------- 6k. phones: pinch zoom on the main map, and a tap goes to what the finger meant ---------- */
  function COARSE() { try { return matchMedia("(pointer: coarse)").matches; } catch (e) { return false; } }
  {
    const tp = new Map(); let pz = null, lastType = "mouse", tapOwn = false, zoomed = false;
    svg.addEventListener("pointerdown", (e) => {
      lastType = e.pointerType || "mouse";
      if (e.pointerType === "mouse") return;
      tp.set(e.pointerId, [e.clientX, e.clientY]);
      if (tp.size === 2) {
        const [a, c] = [...tp.values()], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], q = mapPoint({ clientX: m[0], clientY: m[1] });
        pz = { d: Math.max(10, Math.hypot(a[0] - c[0], a[1] - c[1])), vb: vb.slice(), m, P: [q[0], -q[1]] };
        drag = null; moved = true; ftip.hidden = true;
      }
    });
    // a finger always wobbles a little: under 10 px it is still a tap, not a pan
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") return;
      if (tp.has(e.pointerId)) tp.set(e.pointerId, [e.clientX, e.clientY]);
      if (pz && tp.size >= 2) {
        e.stopImmediatePropagation();
        const [a, c] = [...tp.values()], d = Math.max(10, Math.hypot(a[0] - c[0], a[1] - c[1])), m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
        const w = Math.min(VB0[2] * 1.4, Math.max(VB0[2] / 12, pz.vb[2] * (pz.d / d))), f = w / pz.vb[2];
        vb = [pz.P[0] - (pz.P[0] - pz.vb[0]) * f, pz.P[1] - (pz.P[1] - pz.vb[1]) * f, w, (w * VB0[3]) / VB0[2]];
        setVB();
        const sc = scale(); vb[0] -= (m[0] - pz.m[0]) * sc; vb[1] -= (m[1] - pz.m[1]) * sc; setVB();
        zoomed = true; return;
      }
      if (drag && !moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) e.stopImmediatePropagation();
    }, true);
    const up = (e) => {
      if (!tp.has(e.pointerId)) return;
      tp.delete(e.pointerId);
      if (tp.size < 2 && pz) { pz = null; drag = null; moved = true; setTimeout(() => (moved = false), 350); if (zoomed) { zoomed = false; markers(); labels(); } }
    };
    window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", up, true);
    // a tap: the nearest marker within 18 px wins (restroom, park feature or informal restroom); otherwise the block under the finger, even under a dot
    svg.addEventListener("click", (e) => {
      if (tapOwn || lastType === "mouse" || moved || st.adding || root.classList.contains("v52pinning") || CITY.on) return;
      const x = e.clientX, y = e.clientY;
      let best = null, bd = 18;
      svg.querySelectorAll("[data-r], [data-f], [data-v6fd]").forEach((m) => {
        const r = m.getBoundingClientRect(); if (!r.width && !r.height) return;
        if (getComputedStyle(m).display === "none" || m.getAttribute("pointer-events") === "none") return;
        const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y) - (m.dataset.r ? 2 : 0);
        if (d < bd) { bd = d; best = m; }
      });
      let to = best;
      if (!to) to = document.elementsFromPoint(x, y).find((n) => n.dataset && n.dataset.i != null && svg.contains(n)) || null;
      if (!to || to === e.target) return;
      e.stopImmediatePropagation(); e.preventDefault();
      if (to.dataset.v6fd != null) { showF({ target: to, clientX: x, clientY: y }); return; }
      ftip.hidden = true;
      tapOwn = true;
      try { to.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window })); } finally { tapOwn = false; }
    }, true);
  }

  /* ---------- 6k. the district card waits for FLUSH! ---------- */
  const cta = document.createElement("div");
  cta.className = "card v6cta"; cta.id = "v6cta";
  cta.innerHTML = `<h3>Where should the next restrooms go?</h3><p class="small">Press FLUSH! to place the 10 best next sites in this district on the map, with who is out of reach and why.</p><button class="btn pri flush" type="button" id="v6flushgo">FLUSH!</button>`;
  const ctaPlace = () => { const fc = document.querySelector("#side > .v51factcard"); if (fc && cta.nextElementSibling !== fc) fc.before(cta); };
  ctaPlace();
  cta.addEventListener("click", (e) => {
    if (e.target.id !== "v6flushgo" || !D) return;
    const b10 = $("v52flush10");
    if (b10) b10.click(); else pick();
  });
  function flushGate() {
    // the card shows only while this district's FLUSH! sites are on the map; switching district clears them, so a revisit asks again
    ctaPlace();
    const on = !!(D && st.picks && st.picks.length);
    root.classList.toggle("v6flushed", on);
    cta.hidden = on || CITY.on || !D;
  }

  // the card describes the district as it is today; the FLUSH! sites are shown as their effect, not mixed into "Out of reach"
  {
    const _ds = window.districtSummary;
    window.districtSummary = function (p) {
      if (!D || !st.picks || !st.picks.length) return _ds.apply(this, arguments);
      const keep = RES; let farNow = 0;
      D.blocks.forEach((b, i) => { if (keep[i] && keep[i].cls === 2) farNow += b.pop; });
      let h;
      try { RES = scoreAll(D, st, []); h = _ds.apply(this, arguments); } finally { RES = keep; }
      const n = st.picks.length, T = (p && p.T) || P().T;
      return h.replace(/(from an open restroom\.)(<\/dd>)/, `$1<br><span class="v6after">With the ${n} FLUSH! site${n === 1 ? "" : "s"}: <b>${farNow.toLocaleString()}</b>.</span>$2`);
    };
  }

  /* ---------- 8. a plain guide (replaces Pip) ---------- */
  const G = document.createElement("div");
  G.id = "v6guide"; G.className = "v6guide"; G.hidden = true; G.setAttribute("role", "dialog"); G.setAttribute("aria-label", "Guide");
  document.body.appendChild(G);
  let gAt = 0;
  const TS = ["105", "2 Times Square"];
  const tsFacts = () => {
    if (!D || D.id !== TS[0] || st.sel == null) return "";
    const b = D.blocks[st.sel], r = RES[st.sel], p = P();
    const R = counted(D, st, []).map((x) => ({ x, d: Math.hypot(x.x - b.c[0], x.y - b.c[1]) })).sort((a, c) => a.d - c.d).slice(0, 3);
    return `<p class="v6gl"><b>Right now:</b> 2 Times Square is ${TIERNAME[r.g].toLowerCase()}${r.drv >= 0 ? `, set by ${DRV[r.drv]}` : ""}. Nearest open restrooms: ${R.map((o) => `<a href="#" data-v6r="${esc(o.x._k)}">${esc(o.x.n)}</a> (${Math.max(1, Math.round((o.d * (p.det || 1.45)) / p.speed))} min)`).join(", ")}.</p>`;
  };
  const picksFacts = () => {
    if (!D || !st.picks.length) return "";
    const R = scoreAll(D, st, []);
    return `<p class="v6gl"><b>FLUSH! picked:</b></p><ol class="v6gp">${st.picks.map((i) => `<li><a href="#" data-v6pick="${i}">${esc(place(D.blocks[i]))}</a>, ${TIERNAME[R[i].g].toLowerCase()}${R[i].drv >= 0 ? `, ${DRV[R[i].drv]}` : ""}</li>`).join("")}</ol>`;
  };
  const STEPS = [
    { t: "Welcome", p: "This map shows where New York City most needs public restrooms, block by block, and every restroom it already has. The tour takes about a minute.", hello: true },
    { t: "1 of 5 · Pick a place", p: "Choose a community district from the list above the map, or Entire city to see all five boroughs. You can also search an address.", a: ["Show the entire city", () => { dsel.value = "city"; dsel.dispatchEvent(new Event("input", { bubbles: true })); }] },
    { t: "2 of 5 · Read one block", p: "Every block gets a need tier from 1 (least) to 5 (most). 2 Times Square sits on one of the City's busiest street types, so busy sidewalks rate it high.", a: ["Open Times Square", () => { leaveCity(); storyBlock(TS[0], TS[1]); }], live: tsFacts },
    { t: "3 of 5 · FLUSH!", p: "FLUSH! places restrooms one at a time on the neediest block where one is allowed, counting each as open before it picks the next, so they spread out.", a: ["FLUSH! 3 sites in Midtown", () => { leaveCity(); if (!D || D.id !== TS[0]) storyBlock(TS[0], TS[1]); $("npick").value = 3; pick(); }], live: picksFacts },
    { t: "4 of 5 · Lenses", p: "The menus above the map open lenses: coverage, closed restrooms, zoning, flood risk, cleaning crews and more. A lens adds layers and a panel; it never changes a tier.", a: ["Try Flood risk", () => { leaveCity(); setLens("flood"); }] },
    { t: "5 of 5 · Your turn", p: "Search an address or use Nearest restroom to me. Every site still needs a visit. Know a restroom the map is missing? Tell us on Feedback.", done: true },
  ];
  function gDraw() {
    const s = STEPS[gAt];
    G.innerHTML = `<div class="v6gbox"><button type="button" class="v6gx" data-g="close" aria-label="Close the guide">✕</button><h3>${esc(s.t)}</h3><p>${esc(s.p)}</p>${s.live ? s.live() : ""}<div class="v6gbtns">${s.hello ? `<button type="button" class="btn pri" data-g="next">Take the tour</button><button type="button" class="btn" data-g="close">Explore on my own</button>` : `${s.a ? `<button type="button" class="btn act" data-g="act">${esc(s.a[0])}</button>` : ""}<span class="v6gsp"></span><button type="button" class="btn" data-g="back">Back</button>${s.done ? `<button type="button" class="btn pri" data-g="close">Done</button>` : `<button type="button" class="btn pri" data-g="next">Next</button>`}`}</div></div>`;
  }
  function gOpen(at) { gAt = at || 0; G.hidden = false; gDraw(); }
  function gClose() { G.hidden = true; lsS("v6-guide", "seen"); lsS("v52-guide", "seen"); }
  G.addEventListener("click", (e) => {
    const p = e.target.closest && e.target.closest("[data-v6pick]");
    if (p) { e.preventDefault(); st.sel = +p.dataset.v6pick; st.selR = null; render(); return; }
    const b = e.target.closest && e.target.closest("[data-g]"); if (!b) return;
    const k = b.dataset.g;
    if (k === "close") return gClose();
    if (k === "next") { gAt = Math.min(STEPS.length - 1, gAt + 1); return gDraw(); }
    if (k === "back") { gAt = Math.max(1, gAt - 1); return gDraw(); }
    if (k === "act") { STEPS[gAt].a[1](); setTimeout(gDraw, 150); }
  });
  document.addEventListener("keydown", (e) => { if (!G.hidden && e.key === "Escape") gClose(); });
  window.v52guide = (s) => { if ((location.hash || "#map") !== "#map") { location.hash = "map"; tab(); } gOpen(s || 0); };
  const pip = $("v52pip");
  if (pip) { pip.hidden = true; new MutationObserver(() => { if (!pip.hidden) { pip.hidden = true; root.classList.remove("v52pipopen"); if (lsG("v6-guide") !== "seen" && G.hidden) gOpen(0); } }).observe(pip, { attributes: true }); }
  const tourA = $("v51tour"); if (tourA) tourA.onclick = (e) => { e.preventDefault(); window.v52guide(0); };
  if ($("v52help")) $("v52help").onclick = () => window.v52guide(1);
  if (lsG("v6-guide") !== "seen") setTimeout(() => { if ((location.hash || "#map") === "#map" && G.hidden) gOpen(0); }, 1200);

  /* ---------- 9. pages ---------- */
  function pages() {
    const ah = document.querySelector("#tab-about h2"); if (ah && /^FLUSHING$/.test(ah.textContent.trim())) ah.textContent = "Project F.L.U.S.H.I.N.G";
    const rk = $("ragkey"), dock = document.querySelector(".v51dock");
    const dcol = dock && dock.querySelector(".v51dk-d");
    if (rk && dcol && rk.parentElement !== dcol) { dcol.appendChild(rk); rk.classList.add("v6rk"); const tsc = document.querySelector(".topstats"); if (tsc && !tsc.querySelector("details") && !tsc.innerText.trim()) tsc.classList.add("v6gone"); }
    const lc = $("listCtl");
    if (lc && !lc.querySelector(".v6hr")) {
      const sw = [...lc.querySelectorAll("button, .seg, [role=group]")].find((n) => /all districts|and nearby/i.test(n.textContent));
      const host = sw ? (sw.closest(".seg, [role=group], .btnrow, div") || sw) : null;
      if (host) host.insertAdjacentHTML("beforebegin", `<hr class="v6hr">`);
    }
    const v5 = $("v5num");
    if (v5 && !$("v6cmp") && v5.children.length) {
      const cc = typeof CCAL === "object" && CCAL && CCAL.best ? CCAL : null, cmp = cc ? (100 - cc.best.within_10_min).toFixed(1) + "%" : "24.6%", strict = cc && cc.strict ? (cc.strict.share * 100).toFixed(1) + "%" : "54.1%";
      v5.insertAdjacentHTML("beforebegin", `<div class="v6cmp" id="v6cmp"><div><b>20.1%</b><span>of New Yorkers are beyond a 10-minute walk, by the <b>City's</b> count (LL58 report, p. 8).</span></div><div><b>${cmp}</b><span>by <b>FLUSHING's</b> count on the same list. The gap is mostly how a walk is measured.</span></div><div class="hot"><b>${strict}</b><span>if only restrooms <b>open, year-round and accessible</b> count.</span></div></div><p class="v6verdict"><b>Bottom line:</b> on the City's own list, FLUSHING finds slightly more need than the City does, and more than twice as much once closed, seasonal and inaccessible restrooms stop counting.</p>`);
      const d = document.createElement("details"); d.className = "v6more"; d.innerHTML = "<summary>The full comparison</summary>"; v5.before(d); d.appendChild(v5);
    }
    const aw = document.querySelector(".v54acroWrap .v52acro, #tab-about .v52acro");
    if (aw && !aw.dataset.v6) { aw.dataset.v6 = 1; aw.outerHTML = `<ul class="v6let">${LET.slice(0, 8).map((l) => `<li><b style="background:${l[5]}">${l[0]}</b><span><strong>${esc(l[1])}.</strong> ${esc(l[2])}</span></li>`).join("")}</ul>`; }
  }
  // Throne page: each borough map outlines every district; Throne and comparison districts are shaded by tier
  function throneMaps() {
    const T = $("tab-throne"); if (!T || T.hidden) return;
    if (!CITY.ds.length || CITY.sig !== sig()) cityBuild();
    const memo = new Set(DATA.memo || []);
    $$(".boro svg[id^=city]", T).forEach((sv) => {
      if (sv.dataset.v6 === CITY.sig) return;
      const bn = sv.id.replace("city", ""), L = CITY.ds.filter((d) => d.id[0] === bn); if (!L.length) return;
      let x0 = 1e12, y0 = 1e12, x1 = -1e12, y1 = -1e12;
      L.forEach((d) => { const B = d.K._B; x0 = Math.min(x0, B[0] * d.s + d.dx); x1 = Math.max(x1, B[2] * d.s + d.dx); y0 = Math.min(y0, B[1] + d.dy); y1 = Math.max(y1, B[3] + d.dy); });
      const m = 300, vbx = [x0 - m, -(y1 + m), x1 - x0 + 2 * m, y1 - y0 + 2 * m].map(Math.round), fs = Math.round(Math.max(vbx[2], vbx[3]) / 30);
      sv.setAttribute("viewBox", vbx.join(" "));
      sv.innerHTML = `<rect x="${vbx[0]}" y="${vbx[1]}" width="${vbx[2]}" height="${vbx[3]}" fill="var(--panel)"/>` + L.map((d) => { const on = memo.has(d.id); return `<g transform="${tf(d)}" data-v6cd="${d.id}" style="cursor:pointer">${on ? d.byG.map((r, g) => (r.length ? `<path d="${pth(r)}" fill="var(--g${g})"/>` : "")).join("") : ""}<path d="${pth(d.K.cd)}" fill="none" stroke="var(--ink)" stroke-width="${on ? 1.4 : 0.7}" vector-effect="non-scaling-stroke" stroke-dasharray="${on ? "5 4" : ""}" opacity="${on ? 0.8 : 0.45}"/></g>`; }).join("")
        + L.filter((d) => memo.has(d.id)).map((d) => `<text x="${d.cx | 0}" y="${-d.cy | 0}" font-size="${fs}" text-anchor="middle" dominant-baseline="central" font-weight="700" fill="var(--ink)" stroke="var(--panel)" stroke-width="${(fs / 6) | 0}" paint-order="stroke" pointer-events="none">*${+d.id.slice(1)}</text>`).join("");
      sv.dataset.v6 = CITY.sig;
    });
  }
  const _cityLive = window.cityLive;
  if (_cityLive) window.cityLive = function () { _cityLive.apply(this, arguments); try { throneMaps(); } catch (e) { console.error(e); } };
  const _tab = window.tab;
  window.tab = function () { _tab.apply(this, arguments); try { pages(); throneMaps(); oneDecor(); listMe(); } catch (e) { console.error(e); } [60, 300].forEach((t) => setTimeout(() => { try { oneDecor(); } catch (e) {} }, t)); };
  const oneHost = $("v52oneblock"); if (oneHost) new MutationObserver(() => { try { oneDecor(); } catch (e) {} }).observe(oneHost, { childList: true });
  const _listRender = window.listRender;
  if (_listRender) window.listRender = function () { _listRender.apply(this, arguments); try { pages(); } catch (e) {} };

  /* ---------- 10. render ---------- */
  const _render = window.render;
  window.render = function () {
    _render.apply(this, arguments);
    clean();
    root.classList.toggle("v6lens", typeof ls === "object" && ls.id !== "siting");
    try { const d = $("detail"), none = st.sel == null && st.selR == null; if (d) d.classList.toggle("v6empty", none); root.classList.toggle("v6pick", !none); } catch (e) {}
    try { flushGate(); } catch (e) {}
    try { legendFix6(); ratioFix(); nearDecorate(); closedEmpty(); oneDecor(); } catch (e) { console.error(e); }
    if (CITY.on) { if (CITY.sig !== sig()) enterCity(); else try { cityUI(); } catch (e) {} }
  };

  /* ---------- 11. the Staten Island Ferry's Whitehall Terminal (not on the City's list; the one restroom FLUSHING adds) ---------- */
  (function ferry() {
    const K = DATA.d["101"]; if (!K || (K.rest || []).some((r) => /Whitehall Terminal/.test(r.n))) return;
    const lon = -74.01313, lat = 40.7013;
    const [x, y] = [Math.round((lon - K.o[0]) * 111320 * Math.cos((K.o[1] * Math.PI) / 180)), Math.round((lat - K.o[1]) * 110574)];
    const row = { n: "Staten Island Ferry, Whitehall Terminal", t: "Transit", op: "NYC DOT (Staten Island Ferry)", ac: null, ok: 1, se: 0, ev: 1, h: "Open 24 hours (the waiting room may close briefly between 1 and 4:30 am)", op4: "Year Round", ac5: "", mf: null, cd: ["101", 0], x, y, nt: "Not on the City's Public Restrooms list. Added by FLUSHING: restrooms in the Whitehall Terminal waiting room, 4 South Street. The terminal is ADA accessible; the restrooms' own accessibility is not listed." };
    [K.rest, K._rn, K.r10].forEach((L) => { if (Array.isArray(L) && !L.some((r) => r.n === row.n)) L.push({ ...row }); });
    K._ok = false; K._rl = null;
    if (D && D.id === "101") { const sel = st.sel; load("101"); st.sel = sel; render(); }
  })();

  /* ---------- 12. How it works: the one-block example, colour-coded ---------- */
  const LCOL = Object.fromEntries(LET.slice(0, 8).map((l) => [l[0], l[5]]));
  function oneDecor() {
    const box = $("v52oneblock"); if (!box || box.offsetParent === null) return;
    const tb = box.querySelector("table.steps"); if (!tb || tb.dataset.v6) return;
    tb.dataset.v6 = 1;
    let g = null;
    $$("tr", tb).forEach((tr) => {
      const c = tr.children; if (c.length < 3) return;
      const L = c[0].textContent.trim(), col = LCOL[L] || "#6B7682";
      c[0].innerHTML = `<span class="v6lt" style="background:${col}">${esc(L)}</span>`;
      const v = c[c.length - 1], m = /tier\s*(\d)/i.exec(v.textContent);
      if (m) v.innerHTML = `<span class="v6tc" style="background:var(--g${m[1]});color:${+m[1] >= 3 ? "#fff" : "var(--ink)"}">Tier ${m[1]}</span>`;
      else if (/passes/.test(v.textContent)) v.innerHTML = `<span class="v6tc ok">passes</span>`;
      else if (/^off$/.test(v.textContent.trim())) v.innerHTML = `<span class="v6tc off">off</span>`;
      if (L === "G" && m) { g = +m[1]; tr.classList.add("v6grow"); tr.style.setProperty("--tc", `var(--g${g})`); }
    });
    const head = box.querySelector("p");
    if (head && !box.querySelector(".v6onehead")) {
      const tag = g != null ? `<span class="v6tc" style="background:var(--g${g});color:${g >= 3 ? "#fff" : "var(--ink)"}">Tier ${g}</span>` : `<span class="v6tc off">Served</span>`;
      const div = document.createElement("div"); div.className = "v6onehead"; if (g != null) div.style.setProperty("--tc", `var(--g${g})`);
      div.innerHTML = `<p class="v6kicker">On the map now</p>${head.innerHTML} ${tag} <a href="#map" data-tab="map" class="v6go">See it on the map →</a>`;
      head.replaceWith(div);
    }
  }

  /* ---------- 13. Two lenses after EJNYC: Environmental justice areas, and Health indicators ----------
     EJ areas: New York State's Disadvantaged Communities 2023 (the criteria the City's EJNYC report uses), or the
     federal CEJST 1.0 designation with its eight burden categories. Health: tract indicators from New York State
     (DAC 2023) and CDC PLACES (2023 data), each shown as a percentile among NYC census tracts. All load live on
     opening the lens; tiers never change. */
  const NYC5 = ["Bronx", "Kings", "New York", "Queens", "Richmond"], FIPS5 = ["36005", "36047", "36061", "36081", "36085"];
  const SRC = { dac: { st: null, rows: null, err: "" }, cej: { st: null, rows: null, err: "" }, plc: { st: null, rows: null, err: "" } };
  const HI = [
    ["asthma_ed_rate", "Asthma emergency visits", "dac", 1], ["copd_ed_rate", "COPD emergency visits", "dac", 1], ["mi_hospitalization_rate", "Heart-attack hospital stays", "dac", 1],
    ["premature_deaths", "Premature deaths", "dac", 1], ["low_birth_weight", "Low birth weight", "dac", 1], ["health_insurance_rate", "No health insurance", "dac", 0],
    ["households_disabled", "Households with a disability", "dac", 0], ["LPA", "No leisure-time physical activity", "plc", 1], ["OBESITY", "Obesity", "plc", 0],
    ["MHLTH", "Frequent mental distress", "plc", 0], ["BPHIGH", "High blood pressure", "plc", 0], ["DIABETES", "Diabetes", "plc", 0],
  ];
  const CAT = [["n_clt", "Climate change"], ["n_eny", "Energy"], ["n_hlth", "Health"], ["n_hsg", "Housing"], ["n_pln", "Legacy pollution"], ["n_trn", "Transportation"], ["n_wtr", "Water and wastewater"], ["n_wkfc", "Workforce development"]];
  const jget = (k, d) => { try { const v = JSON.parse(lsG(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  ls.ejd = lsG("v6-ejd") === "fed" ? "fed" : "nys";
  let HON = new Set(jget("v6-hon", HI.filter((h) => h[3]).map((h) => h[0])).filter((k) => HI.some((h) => h[0] === k)));
  let CON = new Set(jget("v6-con", CAT.map((c) => c[0])).filter((k) => CAT.some((c) => c[0] === k)));
  const rankMap = (pairs) => { const v = pairs.filter((p2) => Number.isFinite(p2[1])).sort((x, y) => x[1] - y[1]), n = v.length, m = new Map(); v.forEach(([t], i) => m.set(t, n > 1 ? i / (n - 1) : 0.5)); return m; };
  async function srcLoad(kind) {
    const S = SRC[kind]; if (S.st === "busy" || S.st === "ok") return; S.st = "busy";
    try {
      const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error("answered " + r.status); const j = await r.json(); if (j && j.error) throw new Error(j.error.message || "query refused"); return j; };
      if (kind === "dac") {
        const f = ["geoid", "dac_designation", ...HI.filter((h) => h[2] === "dac").map((h) => h[0])];
        const a = await get("https://data.ny.gov/resource/2e6c-s6fp.json?$select=" + encodeURIComponent(f.join(",")) + "&$where=" + encodeURIComponent(`county in(${NYC5.map((c) => `'${c}'`).join(",")})`) + "&$limit=5000");
        const rows = new Map(a.map((x) => [String(x.geoid), { dac: /^Designated/i.test(x.dac_designation || ""), v: Object.fromEntries(f.slice(2).map((k) => [k, +x[k]])) }]));
        S.rank = Object.fromEntries(f.slice(2).map((k) => [k, rankMap([...rows].map(([t, o]) => [t, o.v[k]]))]));
        S.rows = rows;
      } else if (kind === "plc") {
        const ms = HI.filter((h) => h[2] === "plc").map((h) => h[0]);
        const a = await get("https://data.cdc.gov/resource/cwsq-ngmh.json?$select=locationname,measureid,data_value&$where=" + encodeURIComponent(`countyfips in(${FIPS5.map((c) => `'${c}'`).join(",")}) AND measureid in(${ms.map((m) => `'${m}'`).join(",")})`) + "&$limit=50000");
        const rows = new Map();
        a.forEach((x) => { const t = String(x.locationname); if (!rows.has(t)) rows.set(t, { v: {} }); rows.get(t).v[x.measureid] = +x.data_value; });
        S.rank = Object.fromEntries(ms.map((k) => [k, rankMap([...rows].map(([t, o]) => [t, o.v[k]]))]));
        S.rows = rows;
      } else {
        const where = FIPS5.map((c) => `geoid10 like '${c}%'`).join(" OR ");
        const j = await get("https://arcgis.netl.doe.gov/server/rest/services/Hosted/Energy_Transition_Atlas_493d6/FeatureServer/2/query?where=" + encodeURIComponent(where) + "&outFields=" + encodeURIComponent(["geoid10", "sn_c", ...CAT.map((c) => c[0])].join(",")) + "&returnGeometry=false&resultRecordCount=16000&f=json");
        S.rows = new Map((j.features || []).map((f2) => { const x = f2.attributes || {}; return [String(x.geoid10), { d: +x.sn_c === 1, c: Object.fromEntries(CAT.map((c) => [c[0], +x[c[0]] === 1])) }]; }));
        if (!S.rows.size) throw new Error("no NYC tracts in the reply");
      }
      S.st = "ok";
    } catch (e) { S.st = "err"; S.err = e.message; }
    if (D && (ls.id === "ej" || ls.id === "health")) render();
  }
  const tractOf = (b) => String(b.id || "").slice(0, 11);
  // 2020 tracts split from a 2010 tract end in 01, 02…; the 2010 parent ends in 00
  const look = (M, t) => (M.has(t) ? M.get(t) : M.get(t.slice(0, 9) + "00"));
  const isEJ = (t) => {
    if (ls.ejd === "fed") { const o = SRC.cej.rows && look(SRC.cej.rows, t); return !!(o && o.d && CAT.some(([k]) => CON.has(k) && o.c[k])); }
    const o = SRC.dac.rows && SRC.dac.rows.get(t); return !!(o && o.dac);
  };
  const healthOf = (t) => {
    const parts = [];
    HI.forEach(([k, , src]) => { if (!HON.has(k)) return; const S = SRC[src]; if (!S.rank) return; const r = S.rank[k].get(t) ?? S.rank[k].get(t.slice(0, 9) + "00"); if (r != null) parts.push([k, r]); });
    if (!parts.length) return null;
    return { p: (parts.reduce((s2, x) => s2 + x[1], 0) / parts.length) * 100, worst: parts.sort((x, y) => y[1] - x[1])[0][0] };
  };
  const HB = ["#f2f0f7", "#cbc9e2", "#9e9ac8", "#756bb1", "#54278f"];
  const hBin = (p2) => (p2 == null ? -1 : Math.min(4, Math.floor(p2 / 20)));
  const need = () => (ls.id === "ej" ? [ls.ejd === "fed" ? "cej" : "dac"] : ls.id === "health" ? [...new Set(HI.filter((h) => HON.has(h[0])).map((h) => h[2]))] : []);
  const ready = () => need().every((k) => SRC[k].st === "ok");
  // health: blocks shaded by percentile; EJ: tiers stay, EJ tracts hatched on top (as the flood plain is)
  const _lensFill2 = window.lensFill;
  window.lensFill = function (i, r) {
    if (ls.id === "health" && st.view === "need" && !st.on.F) { if (!ready()) return { o: 0.35 }; const h = healthOf(tractOf(D.blocks[i])), b = h ? hBin(h.p) : -1; return b >= 0 ? { f: HB[b], o: 1 } : { f: "var(--g0)", o: 0.3 }; }
    if (ls.id === "ej") return null;
    return _lensFill2.apply(this, arguments);
  };
  let TSEL = null; // the tract picked from a lens list
  const _lensOverlay3 = window.lensOverlay;
  window.lensOverlay = function () {
    _lensOverlay3.apply(this, arguments);
    try {
      if (!gX || !D) return;
      const k = scale();
      if (ls.id === "ej" && ready()) {
        let defs = svg.querySelector("defs"); if (!defs) { defs = el("defs", {}); svg.prepend(defs); }
        if (!svg.querySelector("#v6ejh")) { const pat = el("pattern", { id: "v6ejh", width: 9, height: 9, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }); pat.appendChild(el("line", { x1: 0, y1: 0, x2: 0, y2: 9, stroke: "#5b1f8a", "stroke-width": 3.2 })); defs.appendChild(pat); }
        const g = []; D.blocks.forEach((b) => { if (isEJ(tractOf(b))) g.push(...b.g); });
        if (g.length) { gX.appendChild(el("path", { d: pth(g), fill: "url(#v6ejh)", "pointer-events": "none" })); gX.appendChild(el("path", { d: pth(g), fill: "none", stroke: "#5b1f8a", "stroke-width": 0.6 * k, "pointer-events": "none" })); }
      }
      if (TSEL && TSEL.d === D.id && (ls.id === "ej" || ls.id === "health")) {
        const g = D.blocks.filter((b) => tractOf(b) === TSEL.t).flatMap((b) => b.g);
        if (g.length) { gX.appendChild(el("path", { d: pth(g), fill: "none", stroke: "var(--ink)", "stroke-width": 3 * k, "pointer-events": "none" })); if (TSEL.pulse) gX.appendChild(el("path", { d: pth(g), class: "v6tpulse", fill: "none", stroke: "var(--accent)", "stroke-width": 6 * k, "pointer-events": "none" })); }
      }
    } catch (e) { console.error(e); }
  };
  function tractFocus(t) {
    const bs = D.blocks.filter((b) => tractOf(b) === t); if (!bs.length) return;
    const B = Geo.bbox(bs.flatMap((b) => b.g)), m = 220;
    let w = B[2] - B[0] + 2 * m, h = B[3] - B[1] + 2 * m; const a = vb[2] / vb[3];
    if (w / h < a) w = h * a; else h = w / a;
    vb = [(B[0] + B[2]) / 2 - w / 2, -(B[1] + B[3]) / 2 - h / 2, w, h]; setVB();
    TSEL = { d: D.id, t, pulse: true }; render();
    setTimeout(() => { if (TSEL && TSEL.t === t) { TSEL.pulse = false; render(); } }, 2600);
    allow(600); mb.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  document.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest("[data-v6t]"); if (!a) return; e.preventDefault(); tractFocus(a.dataset.v6t); });
  const tname = (t) => "Tract " + String(+t.slice(5, 9)) + (t.slice(9) !== "00" ? "." + t.slice(9) : "");
  const _lensLegend = window.lensLegend;
  window.lensLegend = function () {
    if (ls.id === "health") return `<b style="color:var(--ink)">Health indicators: percentile among NYC tracts</b>` + ["0–20th", "20–40th", "40–60th", "60–80th", "80–100th (most burden)"].map((t, k2) => `<span><i style="background:${HB[k2]}"></i>${t}</span>`).join("");
    if (ls.id === "ej") return `<b style="color:var(--ink)">${ls.ejd === "fed" ? "Federal disadvantaged communities (CEJST)" : "Environmental Justice Areas (NYS DAC)"}</b><span><i style="background:repeating-linear-gradient(45deg,#5b1f8a 0 2px,transparent 2px 5px);border-color:#5b1f8a"></i>${ls.ejd === "fed" ? "Disadvantaged tract" : "EJ Area"}, need tiers underneath</span>`;
    return _lensLegend.apply(this, arguments);
  };
  const LQ2 = { ej: "Which blocks that need a restroom are in Environmental Justice Areas or federally designated disadvantaged communities?", health: "Where are health burdens highest (asthma, heart attacks, physical inactivity and more), and do they meet a restroom gap?" };
  [["ej", "Land and zoning", "Environmental justice areas"], ["health", "People and places", "Health indicators"]].forEach(([id, g, name]) => {
    let L = LENSES.find((x) => x.id === id);
    if (!L) LENSES.push((L = { id, keys: ["H", "I"], who: "MOCEJ, Health" }));
    Object.assign(L, { g, name, q: LQ2[id] });
  });
  const _lensPanel3 = window.lensPanel;
  window.lensPanel = function () {
    _lensPanel3.apply(this, arguments);
    if ((ls.id !== "ej" && ls.id !== "health") || !D) return;
    const box = $("lens"); box.hidden = false;
    need().forEach((k) => { if (!SRC[k].st) srcLoad(k); });
    const nm = esc(D.name.split(" · ")[0]), L = LENSES.find((x) => x.id === ls.id);
    const q = `<p class="v51q lensq"><span class="lensl">This lens answers</span><b>${esc(L.q)}</b></p>`;
    const errs = need().filter((k) => SRC[k].st === "err").map((k) => `${{ dac: "data.ny.gov", cej: "the CEJST copy (DOE)", plc: "CDC PLACES" }[k]}: ${esc(SRC[k].err)}`);
    const status = !ready() ? `<p class="small">${errs.length ? `Could not load ${errs.join("; ")}. <button type="button" class="btn" id="v6ejR">Try again</button>` : "Loading from the data portals…"}</p>` : "";
    let pop = 0, popIn = 0, hi = 0, hiIn = 0; const tr = new Map();
    if (ready()) D.blocks.forEach((b, i) => {
      const t = tractOf(b), rr = RES[i], gap = rr && rr.g >= 4 && rr.cls === 2, o = tr.get(t) || { n: 0, gap: 0, pop: 0 };
      pop += b.pop; if (gap) hi++; o.n++; o.pop += b.pop; if (gap) o.gap++; tr.set(t, o);
      if (ls.id === "ej" ? isEJ(t) : (healthOf(t) || {}).p >= 80) { popIn += b.pop; if (gap) hiIn++; }
    });
    let body = "";
    if (ls.id === "ej") {
      const ctl = `<div class="v6zctl"><label>Designation <select id="v6ejd"><option value="nys">NYS Disadvantaged Communities (EJNYC's EJ Areas)</option><option value="fed">Federal disadvantaged communities (CEJST)</option></select></label></div>`
        + (ls.ejd === "fed" ? `<div class="v6chk"><span class="small">Burdened in</span>${CAT.map(([k, t]) => `<label><input type="checkbox" data-v6c="${k}" ${CON.has(k) ? "checked" : ""}>${t}</label>`).join("")}</div>` : "");
      const list = [...tr.entries()].filter(([t]) => isEJ(t)).sort((x, y) => y[1].gap - x[1].gap || y[1].pop - x[1].pop).slice(0, 6);
      body = ctl + (ready() ? `<div class="stat"><div><b>${pc(popIn, pop)}%</b><span>of residents live in ${ls.ejd === "fed" ? "a disadvantaged tract" : "an EJ Area"}</span></div><div><b>${hiIn} of ${hi}</b><span>tier 4–5 blocks beyond the walk are in one</span></div></div>`
        + (list.length ? `<p><b>${ls.ejd === "fed" ? "Disadvantaged tracts" : "EJ Areas"} with the most need here</b> (click to see on the map):</p><ol class="v6ejtop">${list.map(([t, o]) => `<li><a href="#" data-v6t="${t}">${tname(t)}</a>: ${o.gap} tier 4–5 gap block${o.gap === 1 ? "" : "s"}, ${nf(o.pop)} residents</li>`).join("")}</ol>` : `<p>No tract here is ${ls.ejd === "fed" ? "federally designated" : "an EJ Area"} on these settings.</p>`) : "");
    } else {
      const list = ready() ? [...tr.entries()].map(([t, o]) => [t, o, healthOf(t)]).filter((x) => x[2]).sort((x, y) => y[2].p - x[2].p).slice(0, 6) : [];
      const HN = Object.fromEntries(HI.map((h) => [h[0], h[1]]));
      body = `<div class="v6chk"><span class="small">Indicators in the average</span>${HI.map(([k, t, src]) => `<label><input type="checkbox" data-v6h="${k}" ${HON.has(k) ? "checked" : ""}>${t} <em>${src === "dac" ? "NYS" : "CDC"}</em></label>`).join("")}</div>`
        + (ready() && HON.size ? `<div class="stat"><div><b>${pc(popIn, pop)}%</b><span>of residents live in a tract in the city's top fifth for these indicators</span></div><div><b>${hiIn} of ${hi}</b><span>tier 4–5 blocks beyond the walk are in one</span></div></div>`
        + (list.length ? `<p><b>Highest health burden here</b> (click to see on the map):</p><ol class="v6ejtop">${list.map(([t, o, h]) => `<li><a href="#" data-v6t="${t}">${tname(t)}</a>: ${Math.round(h.p)}th percentile, worst for ${esc(HN[h.worst].toLowerCase())}${o.gap ? ` · ${o.gap} tier 4–5 gap block${o.gap > 1 ? "s" : ""}` : ""}</li>`).join("")}</ol>` : "") : HON.size ? "" : `<p>Tick at least one indicator.</p>`);
    }
    const more = `<details class="v6more"><summary>More detail</summary><p class="small">${ls.id === "ej"
      ? "EJ Areas: census tracts New York State designates as Disadvantaged Communities (2023), the definition the City's EJNYC report uses (data.ny.gov 2e6c-s6fp). Federal: tracts identified as disadvantaged by the Climate and Economic Justice Screening Tool 1.0 (2022), read from the U.S. Department of Energy's public copy since the federal site was taken down in January 2025; CEJST uses 2010 tracts, matched to their 2020 parts."
      : "Each indicator is ranked among NYC census tracts (0 = lowest, 100 = highest burden) and the ticked ones are averaged. New York State DAC 2023 (data.ny.gov 2e6c-s6fp): emergency visits, hospital stays, premature deaths, low birth weight, insurance, disability. CDC PLACES (data.cdc.gov cwsq-ngmh, 2023 estimates): physical inactivity, obesity, mental distress, blood pressure, diabetes."} Tiers do not change in this view. For more than 100 layers, open the City's <a href="https://experience.arcgis.com/experience/6a3da7b920f248af961554bdf01d668b" target="_blank" rel="noopener">EJNYC Mapping Tool</a>.</p></details>`;
    box.innerHTML = `<h3>${esc(L.name)} · ${nm}</h3>${q}${status}${body}${more}`;
    const rb = $("v6ejR"); if (rb) rb.onclick = () => { need().forEach((k) => { if (SRC[k].st === "err") SRC[k].st = null; }); lensPanel(); };
    const dd = $("v6ejd"); if (dd) { dd.value = ls.ejd; dd.onchange = (e) => { ls.ejd = e.target.value; lsS("v6-ejd", ls.ejd); render(); }; }
    box.querySelectorAll("[data-v6c]").forEach((c) => (c.onchange = () => { c.checked ? CON.add(c.dataset.v6c) : CON.delete(c.dataset.v6c); lsS("v6-con", JSON.stringify([...CON])); render(); }));
    box.querySelectorAll("[data-v6h]").forEach((c) => (c.onchange = () => { c.checked ? HON.add(c.dataset.v6h) : HON.delete(c.dataset.v6h); lsS("v6-hon", JSON.stringify([...HON])); render(); }));
  };
  const _load2 = window.load;
  window.load = function () { TSEL = null; return _load2.apply(this, arguments); };
  try { lensBar(); } catch (e) {}
  // Sources › Keeping the data current: current lens names, and the datasets the new lenses load live
  try {
    FEEDS.forEach((f) => { if (f[1] === "43nn-pn8j") { f[3] = "Informal restrooms lens"; f[5] = "In the map: Informal restrooms (loads with the lens)"; } if (f[1] === "fn4k-qyk2") f[3] = "Public land & City property lens"; });
    [["data.cityofnewyork.us", "rvih-nhyn", "Privately Owned Public Spaces (POPS)", "Informal restrooms lens (indoor spaces)", "live", "In the map: Informal restrooms (loads with the lens)"],
     ["data.ny.gov", "2e6c-s6fp", "Disadvantaged Communities (DAC) 2023", "Environmental justice areas and Health indicators lenses", "live", "In the map: loads with the lens"],
     ["data.cdc.gov", "cwsq-ngmh", "CDC PLACES: census tract estimates", "Health indicators lens (physical activity and more)", "live", "In the map: loads with the lens"]]
      .forEach((r) => { if (!FEEDS.some((f) => f[1] === r[1])) FEEDS.push(r); });
    if (typeof feedsRender === "function") feedsRender();
  } catch (e) {}

  /* ---------- 14. Directory: closest restroom to me ---------- */
  function listMe() {
    const lc = $("listCtl"); if (!lc || $("v6meList")) return;
    lc.insertAdjacentHTML("afterbegin", `<div class="btnrow v6merow"><button type="button" class="btn pri" id="v6meList">◎ Closest restroom to me</button><span class="small">Opens the map, finds the nearest open restroom and circles it.</span></div>`);
    $("v6meList").onclick = () => { location.hash = "map"; try { tab(); } catch (e) {} meFind(); };
  }
  const _listRender2 = window.listRender;
  if (_listRender2) window.listRender = function () { _listRender2.apply(this, arguments); try { listMe(); } catch (e) {} };

  // 6h: the menu leaves the pixel-art hero and gets its own grey bar right under it, which follows the page
  const topEl = document.querySelector(".top"), navEl = topEl && topEl.querySelector(":scope > nav");
  if (topEl && navEl && !document.getElementById("v6bar")) {
    const bar = document.createElement("div"); bar.id = "v6bar"; bar.className = "top v6bar";
    topEl.after(bar); bar.appendChild(navEl);
  }
  // 6i: the opened "how the tiles are rated" table and note get their own full-width row under the tiles, so they never sit on top of them
  const rkFix = () => {
    const key = $("ragkey"), dock = key && key.closest(".v51dock"); if (!dock) return;
    let row = $("v6rkrow"); if (!row) { row = document.createElement("div"); row.id = "v6rkrow"; row.className = "v6rkrow"; row.hidden = true; dock.appendChild(row); }
    else if (row.parentElement !== dock) dock.appendChild(row);
    [...key.children].forEach((c) => { if (c.tagName !== "SUMMARY") row.appendChild(c); });
    row.hidden = !key.open;
    if (!key.dataset.v6rk) { key.dataset.v6rk = "1"; key.addEventListener("toggle", rkFix); }
  };
  rkFix(); setTimeout(rkFix, 600); setTimeout(rkFix, 2000);
  new MutationObserver(() => { const k = $("ragkey"); if (k && [...k.children].some((c) => c.tagName !== "SUMMARY")) rkFix(); }).observe(document.body, { childList: true, subtree: true });
  // a quick second tap on a map button is two zoom steps, never a page zoom
  document.addEventListener("dblclick", (e) => { if (e.target.closest && e.target.closest("#mapbox button, .zoom button, .v6czoom button")) e.preventDefault(); }, true);

  fillDistricts && addCityOpt();
  pages();
  const badge = document.querySelector(".proto"); if (badge) badge.textContent = "v6.0";
  try { render(); } catch (e) {}
  window.V6 = { CITY, enterCity, leaveCity, openDistrict, gOpen, nearestOf, showRest };
})();
