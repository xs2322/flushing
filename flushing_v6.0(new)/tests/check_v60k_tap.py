import asyncio,sys,json,random
from playwright.async_api import async_playwright
U=__import__('pathlib').Path(__file__).resolve().parents[1].joinpath('dist/index.html').as_uri()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.add_init_script("localStorage.setItem('v6-guide','seen')")
        async def rt(route):
            u=route.request.url
            if 'data.cityofnewyork.us' in u and '43nn' in u:
                random.seed(1); rows=[{'dba':f'Cafe {k}','camis':str(k),'building':'1','street':'Fulton St','boro':'Brooklyn','latitude':str(40.688+random.random()*0.012),'longitude':str(-73.995+random.random()*0.02),'cuisine_description':'Coffee/Tea','zipcode':'11201'} for k in range(int(sys.argv[1]) if len(sys.argv)>1 else 400)]
                await route.fulfill(status=200,content_type='application/json',body=json.dumps(rows))
            else: await route.fulfill(status=200,content_type='application/json',body='[]')
        await pg.route('https://**/*',rt)
        await pg.goto(U); await pg.wait_for_timeout(3000)
        await pg.select_option('#dist','302'); await pg.wait_for_timeout(800)
        await pg.evaluate("()=>{const s=[...document.querySelectorAll('select')].find(s=>[...s.options].some(o=>o.value==='food'));s.value='food';s.dispatchEvent(new Event('change',{bubbles:true}));s.dispatchEvent(new Event('input',{bubbles:true}))}")
        await pg.wait_for_timeout(2500)
        await pg.evaluate("document.scrollingElement.scrollTop=document.getElementById('map').getBoundingClientRect().top+scrollY-150"); await pg.wait_for_timeout(400)
        pts=await pg.evaluate("""()=>{const m=document.getElementById('map'),R=m.getBoundingClientRect();const out=[];
          [...m.querySelectorAll('[data-i]')].forEach(e=>{const r=e.getBoundingClientRect();if(r.width<2)return;const x=r.left+r.width/2,y=r.top+r.height/2;if(x<R.left+5||x>R.right-5||y<Math.max(R.top,0)+5||y>Math.min(R.bottom,innerHeight)-5)return;
            const t=document.elementFromPoint(x,y); if(t===e)return; // only the hard cases: something else is on top
            const ins=document.elementsFromPoint(x,y).includes(e); if(!ins)return;
            out.push([+e.dataset.i,x,y])});
          const sz=[...m.querySelectorAll('[data-v6fd]')].map(e=>Math.round(e.getBoundingClientRect().width)).sort((a,b)=>a-b);
          return {pts:out,dot:sz[Math.floor(sz.length/2)]}}""")
        random.seed(2); P=random.sample(pts['pts'],min(40,len(pts['pts'])))
        good=0; res={}
        for i,x,y in P:
            await pg.evaluate("()=>{st.sel=null;st.selR=null;if(typeof V53!=='undefined')V53.selF=null;render();document.querySelector('.v6ftip').hidden=true}"); await pg.wait_for_timeout(150)
            await pg.evaluate("document.scrollingElement.scrollTop=document.getElementById('map').getBoundingClientRect().top+scrollY-150"); await pg.wait_for_timeout(150)
            xy=await pg.evaluate("(i)=>{const e=document.querySelector('#map [data-i=\"'+i+'\"]');const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}",i)
            x,y=xy
            exp=await pg.evaluate("""([x,y])=>{let best=null,bd=18;document.querySelectorAll('#map [data-r], #map [data-f], #map [data-v6fd]').forEach(m=>{const r=m.getBoundingClientRect();if(!r.width&&!r.height)return;const d=Math.hypot(r.left+r.width/2-x,r.top+r.height/2-y)-(m.dataset.r?2:0);if(d<bd){bd=d;best=m}});return best?(best.dataset.r?'r:'+best.dataset.r:best.dataset.f?'f:'+best.dataset.f:'fd:'+best.dataset.v6fd):null}""",[x,y])
            await pg.touchscreen.tap(x,y); await pg.wait_for_timeout(250)
            got=await pg.evaluate("()=>{const t=document.querySelector('.v6ftip');return st.sel!=null?'b:'+st.sel:st.selR!=null?'r:'+st.selR:(typeof V53!=='undefined'&&V53.selF)?'f:'+V53.selF:(!t.hidden?'fd':'none')}")
            want=('b:%d'%i) if exp is None else (exp if not exp.startswith('fd') else 'fd')
            ok=got==want; good+=ok
            if not ok: print('  miss want',want,'got',got,'at',round(x),round(y), await pg.evaluate('scrollY'))
            res[want[:2]]=res.get(want[:2],[0,0]); res[want[:2]][0]+=ok; res[want[:2]][1]+=1
            await pg.evaluate("document.scrollingElement.scrollTop=document.getElementById('map').getBoundingClientRect().top+scrollY-150")
        print('covered block centres:',len(pts['pts']),'tested',len(P),'correct',good,'by kind',res,'dot px',pts['dot'],errs[:2])
        await b.close()
asyncio.run(main())
