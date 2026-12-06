import sys
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w,mob in [(1440,False),(390,True)]:
            ctx=await b.new_context(viewport={'width':w,'height':900},has_touch=mob,is_mobile=mob)
            pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.add_init_script("localStorage.setItem('v6-guide','seen')")
            await pg.goto(__import__('pathlib').Path(__file__).resolve().parents[1].joinpath('dist/index.html').as_uri()); await pg.wait_for_timeout(3000)
            S="()=>({card:document.querySelector('#side > .v51factcard').offsetParent!==null, cta:document.getElementById('v6cta').offsetParent!==null, picks:st.picks.length, ctaBeforeCard:document.getElementById('v6cta').nextElementSibling===document.querySelector('#side > .v51factcard')})"
            await pg.select_option('#dist','303'); await pg.wait_for_timeout(800)
            print(w,'opened CD3     ',await pg.evaluate(S))
            await pg.click('#v6flushgo'); await pg.wait_for_timeout(800)
            print(w,'after FLUSH!   ',await pg.evaluate(S), 'markers on map:', await pg.evaluate("document.querySelectorAll('#map .pk, #map [data-pk], #map .pick').length"))
            await pg.select_option('#dist','304'); await pg.wait_for_timeout(800)
            print(w,'next district  ',await pg.evaluate(S))
            # settings FLUSH button also reveals
            await pg.evaluate("document.getElementById('pick').click()"); await pg.wait_for_timeout(800)
            print(w,'settings FLUSH ',await pg.evaluate(S))
            await pg.select_option('#dist','303'); await pg.wait_for_timeout(800)
            print(w,'back to CD3    ',await pg.evaluate(S))
            await pg.select_option('#dist','city'); await pg.wait_for_timeout(2500)
            print(w,'city           ',await pg.evaluate("()=>({cta:document.getElementById('v6cta').offsetParent!==null})"), errs[:2])
            await ctx.close()
        await b.close()
asyncio.run(main())
