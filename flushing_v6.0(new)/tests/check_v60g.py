import asyncio
from playwright.async_api import async_playwright
import pathlib
URL = pathlib.Path(__file__).resolve().parents[1].joinpath('dist/index.html').as_uri()
# 6g/6i: on every tab at 390/1024/1440 nothing is sticky (6i dropped the sticky bar), no sideways scroll, and the page reaches its end
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w in (390,1024,1440):
            pg=await b.new_page(viewport={'width':w,'height':800}); errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.add_init_script("localStorage.setItem('v6-guide','seen')")
            await pg.goto(URL); await pg.wait_for_timeout(3000)
            out=[]
            for t in ['Directory','Shortlists','Numbers','Map']:
                await pg.click(f'.top nav >> text={t}'); await pg.wait_for_timeout(500)
                await pg.evaluate("document.scrollingElement.scrollTop=1e6"); await pg.wait_for_timeout(1500); await pg.evaluate("document.scrollingElement.scrollTop=1e6"); await pg.wait_for_timeout(300)
                r=await pg.evaluate("()=>{const sticky=[...document.querySelectorAll('body *')].filter(e=>{const p=getComputedStyle(e).position;return (p==='sticky'||p==='fixed')&&e.offsetParent!==null}).length;return [sticky,document.documentElement.scrollWidth>innerWidth, Math.round(scrollY+innerHeight)>=document.documentElement.scrollHeight-2]}")
                out.append((t,r))
            print(w,out,errs[:2]); await pg.close()
        await b.close()
asyncio.run(main())
