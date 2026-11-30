# 6j: Sites menu 1-10, contact line once, block panel ends at Who to contact, no scroll snapping
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1440,'height':900}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.add_init_script("localStorage.setItem('v6-guide','seen')")
        await pg.goto(__import__('pathlib').Path(__file__).resolve().parents[1].joinpath('dist/index.html').as_uri()); await pg.wait_for_timeout(3000)
        print('npick', await pg.evaluate("[...document.getElementById('npick').options].map(o=>o.value).join(',')+' sel='+document.getElementById('npick').value"))
        await pg.click('#v6bar >> text=Feedback'); await pg.wait_for_timeout(500)
        print('contact:', await pg.evaluate("()=>{const h=[...document.querySelectorAll('h2')].find(h=>/Contact us/.test(h.textContent));return h.nextElementSibling.innerText}"))
        await pg.click('#v6bar >> text=Map'); await pg.wait_for_timeout(500)
        await pg.select_option('#dist','303'); await pg.wait_for_timeout(800)
        vis=lambda: pg.evaluate("()=>[document.querySelector('#side > .v51factcard').offsetParent!==null, document.querySelector('#side > .note').offsetParent!==null, (()=>{const c=document.querySelector('#detail .contacts');return c?c.innerText.trim().split('\\n').pop().slice(-60):'' })()]")
        print('no block   [summary, note, last line]:', await vis())
        await pg.evaluate("()=>{const e=[...document.querySelectorAll('#map [data-i]')][50];e.dispatchEvent(new MouseEvent('click',{bubbles:true}))}"); await pg.wait_for_timeout(800)
        print('block open:', await vis())
        await pg.click('#v51back'); await pg.wait_for_timeout(600)
        print('closed    :', await vis())
        # restroom click
        await pg.evaluate("()=>{const e=document.querySelector('#map [data-r], #map .rm, #map [data-k]');if(e)e.dispatchEvent(new MouseEvent('click',{bubbles:true}))}"); await pg.wait_for_timeout(600)
        print('restroom  :', await vis(), await pg.evaluate("document.documentElement.classList.contains('v6pick')"))
        print('scroll-snap', await pg.evaluate("getComputedStyle(document.documentElement).scrollSnapType")); print('errors',errs[:3]); await b.close()
asyncio.run(main())
