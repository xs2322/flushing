import asyncio,sys
from playwright.async_api import async_playwright
U=__import__('pathlib').Path(__file__).resolve().parents[1].joinpath('dist/index.html').as_uri()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.add_init_script("localStorage.setItem('v6-guide','seen')")
        await pg.goto(U); await pg.wait_for_timeout(3000)
        await pg.select_option('#dist','302'); await pg.wait_for_timeout(800)
        await pg.evaluate("document.scrollingElement.scrollTop=document.getElementById('map').getBoundingClientRect().top+scrollY-150"); await pg.wait_for_timeout(300)
        c=await pg.context.new_cdp_session(pg)
        R=await pg.evaluate("(()=>{const r=document.getElementById('map').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        cx,cy=R
        async def T(type,pts): await c.send('Input.dispatchTouchEvent',{'type':type,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
        st0=await pg.evaluate("[vb.slice(),scrollY]")
        P=lambda: pg.evaluate("(()=>{const q=mapPoint({clientX:%f,clientY:%f});return [Math.round(q[0]),Math.round(q[1])]})()"%(cx,cy))
        p0=await P()
        await T('touchStart',[(cx-30,cy),(cx+30,cy)])
        for k in range(1,11): await T('touchMove',[(cx-30-9*k,cy),(cx+30+9*k,cy)]); await pg.wait_for_timeout(16)
        await T('touchEnd',[]); await pg.wait_for_timeout(500)
        st1=await pg.evaluate("[vb.slice(),scrollY,st.sel]")
        p1=await P()
        print('pinch out: width',round(st0[0][2]),'->',round(st1[0][2]),'(x%.2f)'%(st0[0][2]/st1[0][2]),'| map point under fingers',p0,'->',p1,'| page scrollY',st0[1],'->',st1[1],'| block selected by pinch?',st1[2])
        # pinch in
        await T('touchStart',[(cx-120,cy),(cx+120,cy)])
        for k in range(1,11): await T('touchMove',[(cx-120+9*k,cy),(cx+120-9*k,cy)]); await pg.wait_for_timeout(16)
        await T('touchEnd',[]); await pg.wait_for_timeout(500)
        print('   pinch in: width ->',round(await pg.evaluate('vb[2]')), 'viewport meta', await pg.evaluate("document.querySelector('meta[name=viewport]').content"), errs[:2])
        # one-finger pan still works
        v0=await pg.evaluate('vb[0]')
        await T('touchStart',[(cx,cy)])
        for k in range(1,8): await T('touchMove',[(cx+10*k,cy)]); await pg.wait_for_timeout(16)
        await T('touchEnd',[]); await pg.wait_for_timeout(300)
        print('   one-finger pan dx(map units):',round(await pg.evaluate('vb[0]')-v0))
        await b.close()
asyncio.run(main())
