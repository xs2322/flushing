// 6f checks (deploy build): 6d checks plus the EJ and Health lenses, header art, page fixes (v6.0 on the v5.5 layout): one assertion per note of 28 Nov. Usage: NODE_PATH=... node tests/check_v60b.js dist/index.html
const { chromium } = require('playwright');
const path = require('path'), MOCK = require('./mock_ej_testdata.json');
(async () => {
  const f = path.resolve(process.argv[2] || 'dist/index.html'), fail = [], errs = [], R = {};
  const chk = (ok, what) => { R[what] = !!ok; if (!ok) fail.push(what); };
  const b = await chromium.launch();
  for (const [w, h] of [[390, 844], [1024, 768], [1440, 900]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, geolocation: { latitude: 40.7035, longitude: -74.0125 }, permissions: ['geolocation'] }); const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(w + ': ' + e));
    await pg.route(/data\.ny\.gov\/resource\/2e6c/, (rt) => rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK.dac) }));
    await pg.route(/data\.cdc\.gov/, (rt) => rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK.plc) }));
    await pg.route(/arcgis\.netl\.doe\.gov/, (rt) => rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK.cej) }));
    await pg.route(/data\.cityofnewyork\.us|geosearch/, (rt) => {
      const u = rt.request().url();
      const body = /43nn/.test(u) ? [{ camis: '1', dba: "JOE'S COFFEE", cuisine_description: 'Coffee/Tea', building: '10', street: 'JAY STREET', zipcode: '11201', latitude: '40.6995', longitude: '-73.9195' }]
        : /geosearch/.test(u) ? { features: [{ geometry: { coordinates: [-73.9865, 40.6942] }, properties: { label: 'NYU Tandon, 6 MetroTech Center' } }] } : [];
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    });
    await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
    await pg.goto('file://' + f); await pg.waitForTimeout(5000);
    const sw = await pg.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    chk(sw, `no sideways scroll at ${w}`);
    if (w !== 1440) { await ctx.close(); continue; }
    const r = await pg.evaluate(() => ({
      ver: document.title + '|' + document.querySelector('.proto').textContent,
      stamp: !document.querySelector('.stamp'), kick: !document.querySelector('.titlecard .kick'), acro: !document.querySelector('.titlecard .acro'),
      sub: document.querySelector('.titlecard .sub').textContent.startsWith('Local Law 58 anticipates 1,145 new restrooms by 2035. Where will they go?'),
      layout: !!document.querySelector('.v51mapcard #mapbox') && !document.getElementById('v6stage'),
      city: document.getElementById('dist').options[0].value === 'city',
      guide: !document.getElementById('v6guide').hidden && getComputedStyle(document.getElementById('v52pip')).display === 'none',
      most: [...document.querySelectorAll('.lensq .small')].every((s) => getComputedStyle(s).display === 'none'),
      ratio: /residents per restroom · NYC [\d,]+/.test(document.querySelector('#stat .v54ratio').textContent),
      names: ['zroute', 'food'].map((id) => LENSES.find((l) => l.id === id).name).join('|') === 'Zoning requirements|Informal restrooms' && /^Is there public land \(a park, plaza, or public lot\)/.test(LENSES.find((l) => l.id === 'cityprop').q),
    }));
    chk(/v6\.0.*\|v6\.0/.test(r.ver), 'version v6.0');
    chk(r.stamp && r.kick && r.acro && r.sub, 'hero: no stamp, no blue intro, new line');
    chk(r.layout, 'v5.5 layout kept');
    chk(r.city, 'Entire city in the district list');
    chk(r.guide, 'plain guide replaces Pip');
    chk(r.most, 'no "Most useful to"');
    chk(r.ratio, 'residents-per-restroom tile says what the second number is');
    chk(r.names, 'lens renames and questions');
    await pg.click('#v6guide [data-g=close]');
    // no automatic scrolling on district or lens change
    await pg.evaluate(() => window.scrollTo(0, 0)); await pg.mouse.wheel(0, 300); await pg.waitForTimeout(300);
    const y0 = await pg.evaluate(() => scrollY);
    await pg.selectOption('#dist', '304'); await pg.waitForTimeout(800);
    await pg.evaluate(() => setLens('flood')); await pg.waitForTimeout(800);
    chk(Math.abs((await pg.evaluate(() => scrollY)) - y0) < 2, 'no automatic scrolling');
    // Entire city: lenses greyed until a district is picked
    await pg.selectOption('#dist', 'city'); await pg.waitForTimeout(3000);
    const c = await pg.evaluate(() => ({ on: document.documentElement.classList.contains('v6cityon'), n: document.querySelectorAll('#v6city .v6cd').length, dis: [...document.querySelectorAll('#lensbar select')].every((s) => s.disabled), five: document.querySelectorAll('.v6city5 ol:first-of-type li').length }));
    chk(c.on && c.n === 59 && c.dis && c.five === 5, 'Entire city map, lenses greyed, five findings');
    await pg.selectOption('#dist', '304'); await pg.waitForTimeout(1000);
    chk(await pg.evaluate(() => !document.documentElement.classList.contains('v6cityon') && [...document.querySelectorAll('#lensbar select')].every((s) => !s.disabled) && D.id === '304'), 'picking a district leaves the city view');
    // blue highlight gone on the selected block's card
    await pg.evaluate(() => { st.sel = 0; render(); });
    chk(await pg.evaluate(() => !/rgb\(26, 115, 224\)|rgb\(31, 111, 235\)/.test(getComputedStyle(document.getElementById('detail')).borderColor) && getComputedStyle(document.getElementById('detail')).borderTopWidth !== '2px'), 'no blue highlight on the block card');
    // lenses: clutter off, coverage rule and symbols, closed symbol
    await pg.evaluate(() => setLens('coverage')); await pg.waitForTimeout(800);
    const cv = await pg.evaluate(() => ({ clean: document.documentElement.classList.contains('v6clean'), rule: !!document.querySelector('#lens .v6rule'), paper: !/served on paper/i.test(document.getElementById('legend').textContent + document.getElementById('lens').textContent), sub: !/Subway station restroom/.test(document.getElementById('legend').textContent), x: !!document.querySelector('#legend .v6xs'), clip: gX.getAttribute('clip-path') === 'url(#v6clip)' }));
    chk(cv.clean && cv.rule && cv.paper && cv.sub && cv.x && cv.clip, 'Coverage/ADA: rule, wording, symbols, no subway restrooms, clipped');
    await pg.evaluate(() => { V6.openDistrict('101'); setLens('closed'); }); await pg.waitForTimeout(900);
    chk(await pg.evaluate(() => (LR.closed ? LR.closed.rows.length : 0) === gX.querySelectorAll('g.v6x').length && !!document.querySelector('#legend .v6xs')), 'closed symbol matches Coverage');
    await pg.evaluate(() => setLens('zoning')); await pg.waitForTimeout(900);
    chk(await pg.evaluate(() => gX.getAttribute('clip-path') === 'url(#v6land)' && /Commercial.*Residential.*Manufacturing/.test(document.getElementById('legend').textContent) && document.querySelectorAll('#v6top .v6bidl').length > 0 && !!document.getElementById('v6zbid')), 'Zoning: clipped to land, zoning types, labelled BIDs, separate toggle');
    await pg.evaluate(() => setLens('landmarks')); await pg.waitForTimeout(900);
    chk(await pg.evaluate(() => /Historic district.*Landmark lot.*Special purpose/.test(document.getElementById('legend').textContent) && gX.querySelectorAll('path[fill="url(#v6hd)"]').length > 0), 'Landmarks overlap visible');
    // informal restrooms: loads on open, names and addresses
    await pg.evaluate(() => { V6.openDistrict('302'); setLens('food'); }); await pg.waitForTimeout(1500);
    chk(await pg.evaluate(() => { const F = V5C.fd[D.id]; return F && F.rows && F.rows.length === 1 && /Jay Street/.test(F.rows[0].a) && document.querySelectorAll('[data-v6fd]').length === 1 && /dots|shaded/.test(document.getElementById('lens').textContent); }), 'Informal restrooms load on open, with names');
    // nearest restroom link after a search
    await pg.evaluate(() => setLens('siting'));
    await pg.fill('#q', 'NYU MetroTech'); await pg.click('#qgo'); await pg.waitForTimeout(1500);
    chk(await pg.evaluate(() => !!document.querySelector('#qmsg .v6go') && !!document.querySelector('#side .v6go')), 'nearest restroom link');
    // 6d
    const q7 = await pg.evaluate(() => ({ bullet: !!document.querySelector('.hero .v6bullet path.h-trainst'), rk: !!document.querySelector('.v51dk-d #ragkey'), tools: getComputedStyle(document.querySelector('.v52tools')).position === 'static',
      ferry: allRest(DATA.d['101']).some((r) => /Whitehall Terminal/.test(r.n) && isCounted(DATA.d['101'], r)) }));
    chk(q7.bullet, '7 bullet drawn in pixels');
    chk(await pg.evaluate(() => document.querySelectorAll('.hero .v6kback').length === 4 && !!document.querySelector('.hero .v6isa') && getComputedStyle(document.getElementById('zin')).touchAction === 'manipulation'), 'kiosk solid, wheelchair redrawn, map buttons never zoom the page');
    chk(await pg.evaluate(() => !!document.querySelector('.hero .v6trainbody') && /scale\(0\.6\)/.test(document.querySelector('.hero .h-thd').getAttribute('transform')) && document.querySelectorAll('.hero .v6icon').length === 2), 'header: solid train, kiosk to scale, icons with margins');
    chk(q7.rk, 'tile-rating link in the district row');
    chk(q7.tools, 'no sticky gap above Settings / Tour / search');
    chk(q7.ferry, 'Staten Island Ferry Whitehall Terminal counted in Manhattan CD 1');
    await pg.evaluate(() => { V6.openDistrict('101'); setLens('flood'); });
    await pg.click('#qme'); await pg.waitForTimeout(1500);
    chk(await pg.evaluate(() => ls.id === 'siting' && !!document.querySelector('#map .v6ring') && !!document.querySelector('#map .v6you') && !!st.selR), 'Nearest restroom to me: siting lens, ring and you-dot');
    await pg.evaluate(() => { location.hash = 'list'; }); await pg.waitForTimeout(2000);
    chk(await pg.$('#v6meList'), 'Directory: closest restroom to me button');
    await pg.click('#v6meList'); await pg.waitForTimeout(1800);
    chk(await pg.evaluate(() => (location.hash || '#map') === '#map' && !!document.querySelector('#map .v6ring')), 'Directory button opens the map with the ring');
    await pg.evaluate(() => { storyBlock('105', '2 Times Square'); location.hash = 'method'; }); await pg.waitForTimeout(2000);
    chk(await pg.evaluate(() => !!document.querySelector('.v6onehead') && document.querySelectorAll('#v52oneblock .v6lt').length >= 8 && !!document.querySelector('#v52oneblock .v6tc')), 'How it works: one block colour-coded');
    await pg.evaluate(() => { location.hash = 'map'; }); await pg.waitForTimeout(800);
    await pg.evaluate(() => { V6.openDistrict('101'); setLens('ej'); }); await pg.waitForTimeout(1500);
    const ej = await pg.evaluate(() => ({ g: LENSES.find((l) => l.id === 'ej').g, hatch: !!gX.querySelector('path[fill="url(#v6ejh)"]'), leg: /EJ Area/.test(document.getElementById('legend').textContent), dd: !!document.getElementById('v6ejd'), link: !!document.querySelector('#lens [data-v6t]') }));
    chk(ej.g === 'Land and zoning' && ej.hatch && ej.leg && ej.dd && ej.link, 'EJ areas lens: hatch over tiers, legend, designation dropdown, tract links');
    await pg.selectOption('#v6ejd', 'fed'); await pg.waitForTimeout(1200);
    chk(await pg.evaluate(() => document.querySelectorAll('#lens [data-v6c]').length === 8 && !!gX.querySelector('path[fill="url(#v6ejh)"]') && /CEJST/.test(document.getElementById('legend').textContent)), 'EJ areas: federal CEJST with 8 burden categories');
    await pg.click('#lens [data-v6t]'); await pg.waitForTimeout(500);
    chk(await pg.evaluate(() => !!gX.querySelector('.v6tpulse')), 'EJ tract link zooms and pulses on the map');
    await pg.selectOption('#v6ejd', 'nys'); await pg.waitForTimeout(300);
    await pg.evaluate(() => setLens('health')); await pg.waitForTimeout(1500);
    const hl = await pg.evaluate(() => ({ g: LENSES.find((l) => l.id === 'health').g, n: document.querySelectorAll('#lens [data-v6h]').length, lpa: !!document.querySelector('#lens [data-v6h="LPA"]'), shade: [...document.querySelectorAll('#map path.b')].some((p) => /^#(f2f0f7|cbc9e2|9e9ac8|756bb1|54278f)$/i.test(p.getAttribute('fill'))), link: !!document.querySelector('#lens [data-v6t]'), leg: /percentile/i.test(document.getElementById('legend').textContent) }));
    chk(hl.g === 'People and places' && hl.n === 12 && hl.lpa && hl.shade && hl.link && hl.leg, 'Health indicators lens: 12 sub-indicators incl. physical activity, percentile shading, tract links');
    await pg.click('#lens [data-v6t]'); await pg.waitForTimeout(500);
    chk(await pg.evaluate(() => !!gX.querySelector('.v6tpulse')), 'Health tract link zooms and pulses on the map');
    await pg.evaluate(() => setLens('siting'));
    // 6c quick fixes and safety
    const q6 = await pg.evaluate(() => {
      const rk = document.getElementById('ragkey'), dock = document.querySelector('.v51dock');
      const tmin = document.getElementById('tmin'); tmin.value = '999'; tmin.dispatchEvent(new Event('change'));
      const t = { rk: rk && dock && rk.parentElement === dock.querySelector('.v51dk-d'), top: getComputedStyle(document.querySelector('.topstats')).display === 'none', stat: getComputedStyle(document.querySelector('.lenscard')).position === 'static', range: tmin.value === '20' && P().T === 20, csp: !!document.querySelector('meta[http-equiv="Content-Security-Policy"]'), mail: !/xander\.singh/.test(document.documentElement.innerHTML) };
      tmin.value = '10'; tmin.dispatchEvent(new Event('input', { bubbles: true }));
      setLens('flood'); render();
      t.facts = getComputedStyle(document.querySelector('#side .o-facts')).display === 'none';
      setLens('siting'); render();
      t.factsWait = getComputedStyle(document.querySelector('#side .o-facts')).display === 'none'; // 6k: waits for FLUSH!
      document.getElementById('v6flushgo').click();
      t.factsBack = getComputedStyle(document.querySelector('#side .o-facts')).display !== 'none' && st.picks.length === 10;
      return t; });
    chk(q6.rk && q6.top, 'tile-rating link in the district row, empty card gone');
    chk(q6.stat, 'lens bar does not stick over the map');
    chk(q6.range, 'settings kept in range');
    chk(q6.csp && q6.mail, 'security policy; no personal email');
    chk(q6.facts && q6.factsWait && q6.factsBack, 'district summary only with Sites, and only after FLUSH! (6k)');
    // pages
    for (const [hsh, sel, nm] of [['list', '.v6hr', 'Directory divider'], ['numbers', '#v6cmp', 'City comparison statements'], ['about', '#tab-about .v6let', 'Why FLUSHING list']]) { await pg.evaluate((x) => { location.hash = x; }, hsh); await pg.waitForTimeout(2200); chk(await pg.$(sel), nm); }
    chk(/^Project F\.L\.U\.S\.H\.I\.N\.G$/i.test((await pg.innerText('#tab-about h2')).trim()), 'About: Project F.L.U.S.H.I.N.G');
    for (const t of ['faq', 'throne']) { await pg.evaluate((x) => { location.hash = x; }, t); await pg.waitForTimeout(1200); chk(await pg.evaluate((x) => getComputedStyle(document.querySelector('#tab-' + x + ' .lead')).fontSize === '16px', t), t + ': lead text matches About'); }
    await pg.evaluate(() => { location.hash = 'sources'; }); await pg.waitForTimeout(1200);
    chk(await pg.evaluate(() => getComputedStyle(document.querySelector('#tab-sources > h3.sp')).borderTopWidth === '0px' && getComputedStyle(document.querySelector('#tab-sources > h2')).borderTopWidth === '2px'), 'Sources: rule above Data sources only');
    await pg.evaluate(() => { location.hash = 'throne'; }); await pg.waitForTimeout(3500);
    chk(await pg.evaluate(() => { const s = [...document.querySelectorAll('#tab-throne svg[data-v6]')]; return s.length === 5 && !document.querySelector('.v6tnote') && s.every((x) => ![...x.querySelectorAll('g')].some((g) => g.querySelector('path[opacity="0.55"]'))); }), 'Throne maps: outlines only for other districts');
    await ctx.close();
  }
  chk(!errs.length, 'no page errors');
  await b.close();
  console.log(JSON.stringify(R, null, 1)); if (errs.length) console.log(errs.slice(0, 5));
  console.log(fail.length ? 'FAIL ' + fail.join('; ') : 'ALL PASS');
  process.exit(fail.length ? 1 : 0);
})();
