// v5.3b checks: the fixes from the 9 Nov 2026 method audit (docs/AUDIT_v5.3.md).
// Usage: node tests/check_v53b.js NYC_Bathroom_Demand_Sandbox_v5.3b.html
//  1. cut-offs typed out of order are sorted (and a warning shows); a tier is never reached without passing the one below
//  2. the drop-in rule is a fifth reason, applied whoever lives on the block; its blocks credit it, not vulnerable residents
//  3. no "16 minutes" or "a 10-minute walk" for the 800 m radius; 18 minutes stated
//  4. ties are named in the block steps
//  5. Winter keeps each street's subway class
//  6. invariants on all 36,915 blocks: tier = highest reason (5 reasons), served/partly/gap rule, adding a restroom never
//     raises a tier, raising a cut-off never raises a tier; no page errors
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const f = path.resolve(process.argv[2] || 'NYC_Bathroom_Demand_Sandbox_v5.3b.html'), R = {}, fail = [], errs = [];
  const chk = (ok, what) => { if (!ok) fail.push(what); };
  const html = fs.readFileSync(f, 'utf8');
  R.text = { no16: !/about 16 minutes/.test(html), no10walk: !/DROPIN_M = 800, \/\/ a 10-minute walk/.test(html), has18: (html.match(/18 minutes/g) || []).length, noSlower: !/a slower walker's pace/.test(html) };
  chk(R.text.no16 && R.text.no10walk && R.text.has18 >= 4 && R.text.noSlower, 'wording');
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('v52-guide', 'seen'); } catch (e) {} });
  await pg.goto('file://' + f); await pg.waitForTimeout(4000);
  Object.assign(R, await pg.evaluate(() => {
    const p = P(), out = { inv: 0, n: 0, drop: { blocks: 0, floorMissing: 0, smallNowFloored: 0, credited: 0, creditedToVul: 0 }, tieShown: false, winterClassKept: true };
    const win = { ...st, on: { ...st.on, S: true }, season: 'win' };
    for (const id of DATA.order) {
      const K = prep(DATA.d[id]), Rr = counted(K, st, []), Rw = counted(K, win, []);
      K.blocks.forEach((bk) => {
        const r = calc(K, bk, Rr, p, st); out.n++;
        const top = Math.max(1, ...r.T4), cls = r.walk <= p.T / 2 ? 0 : r.walk <= p.T ? 1 : 2, g = cls === 0 ? 0 : cls === 1 ? Math.max(1, top - 1) : top;
        if (r.T4.length !== 5 || r.top !== top || r.cls !== cls || r.g !== g) out.inv++;
        if (bk.di) { out.drop.blocks++; if (r.T4[4] !== 4) out.drop.floorMissing++; if (bk.pop < MIN_RES && r.g >= 3) out.drop.smallNowFloored++; if (r.drv === 4) out.drop.credited++; if (r.drv === 1 && r.T4[1] < 4) out.drop.creditedToVul++; }
        if (bk._sub > 0) { const w = calc(K, bk, Rw, p, win); if (w.subT !== r.subT) out.winterClassKept = false; }
      });
    }
    // monotone: adding a restroom never raises a tier; raising cut-offs never raises a tier (six districts)
    let mono = 0; for (const id of ['101', '202', '305', '407', '503', '112']) { const K = prep(DATA.d[id]), Rr = counted(K, st, []), base = K.blocks.map((bk) => calc(K, bk, Rr, p, st).g);
      for (let k = 0; k < 6; k++) { const bk = K.blocks[(k * 131) % K.blocks.length], R2 = Rr.concat([{ x: bk.c[0], y: bk.c[1], n: 't', _k: 'zz' + k }]); K.blocks.forEach((b2, i) => { if (calc(K, b2, R2, p, st).g > base[i]) mono++; }); }
      const p2 = { ...p, th: { sub: p.th.sub.map((x) => x * 1.2), vul: p.th.vul.map((x) => x + 0.03), pov: p.th.pov.map((x) => x + 0.03), c311: p.th.c311.map((x) => x + 1) } };
      K.blocks.forEach((b2, i) => { if (calc(K, b2, Rr, p2, st).g > base[i]) mono++; }); }
    out.mono = mono;
    // a tied block names the other reason in its steps
    showDist('101'); load('101'); render();
    const i = RES.findIndex((r) => r.g > 0 && r.tie.length > 1);
    if (i >= 0) { st.sel = i; st.selR = null; render(); out.tieShown = /tied with/.test($('detail').textContent + ($('lens') ? '' : '')) || /tied with/.test(document.body.textContent); }
    // cut-offs out of order: sorted and warned
    $('thvul3').value = 30; $('thvul4').value = 25; $('thvul4').dispatchEvent(new Event('change', { bubbles: true }));
    out.sorted = readTh().vul.join() === '0.2,0.25,0.3,0.35'; out.warned = !$('v53bwarn').hidden;
    $('thvul3').value = 25; $('thvul4').value = 30; $('thvul4').dispatchEvent(new Event('change', { bubbles: true }));
    out.warnClears = $('v53bwarn').hidden;
    return out;
  }));
  chk(R.inv === 0 && R.n === 36915, 'tier rule on every block'); chk(R.mono === 0, 'monotone');
  chk(R.drop.floorMissing === 0 && R.drop.smallNowFloored > 0 && R.drop.credited > 0 && R.drop.creditedToVul === 0, 'drop-in reason');
  chk(R.tieShown, 'ties named'); chk(R.winterClassKept, 'winter keeps subway class'); chk(R.sorted && R.warned && R.warnClears, 'cut-offs sorted and warned');
  R.errors = errs.slice(0, 5); chk(!errs.length, 'page errors');
  console.log(fail.length ? 'FAIL ' + fail.join('; ') : 'PASS', JSON.stringify(R));
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
