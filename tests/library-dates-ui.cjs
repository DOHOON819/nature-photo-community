/* Disposable browser data and mock GitHub reads. No public writes. */
const {chromium}=require(process.env.NATURE_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'..'),output=process.env.NATURE_TEST_OUTPUT||path.join(root,'test-output'),types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file))}catch{res.writeHead(404).end()}});
let browser,writes=0;const errors=[];
(async()=>{
 fs.mkdirSync(output,{recursive:true});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true,executablePath:process.env.NATURE_BROWSER});const base='http://127.0.0.1:'+server.address().port;

 for(const zone of ['Asia/Seoul','America/Los_Angeles']){
 const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:zone,reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Date.now=()=>Date.parse('2026-12-18T09:00:00Z')});
 await page.route('https://api.github.com/**',route=>{if(route.request().method()!=='GET'){writes++;return route.abort()}return route.fulfill({json:[]})});
 await page.goto(base+'/#library');await page.waitForFunction(()=>document.querySelector('#total-count')?.textContent==='975');
 const ids=await page.evaluate(async()=>{const catalog=await(await fetch('./catalog.json')).json(),ids=catalog.slice(0,32).map(p=>p.id);await new Promise((resolve,reject)=>{const q=indexedDB.open('nature-observation-library',1);q.onsuccess=()=>{const db=q.result,tx=db.transaction('items','readwrite');ids.forEach((id,i)=>tx.objectStore('items').put({key:'catalog:'+id,kind:'catalog',id,viewedAt:Date.parse(i<2?'2026-12-16T15:10:00Z':'2026-12-16T14:50:00Z')-i*1000,likedAt:Date.parse(i<8?'2026-12-16T10:00:00Z':'2026-12-15T10:00:00Z')-i*1000}));tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)}});return ids});
 await page.reload();await page.waitForFunction(()=>document.querySelectorAll('.library-card').length===30);
 const dates=()=>page.locator('.library-date time').evaluateAll(es=>es.map(e=>e.dateTime));
 assert.deepEqual(await dates(),zone==='Asia/Seoul'?['2026-12-17','2026-12-16']:['2026-12-16']);
 assert.equal(await page.locator('.library-card').first().getAttribute('data-library-day'),zone==='Asia/Seoul'?'2026-12-17':'2026-12-16');
 await page.locator('#library-more').click();assert.equal(await page.locator('.library-card').count(),32);assert.equal(new Set(await dates()).size,(await dates()).length,'pagination does not duplicate date headings');
 await page.locator('#lang').selectOption('ja',{force:true});assert.match(await page.locator('.library-date time').first().textContent(),/2026年12月/);await page.locator('#lang').selectOption('ko',{force:true});
 await page.evaluate(()=>scrollTo(0,0));await page.locator('.library-photo img').first().evaluate(e=>e.decode());await page.screenshot({path:path.join(output,'library-dates-'+zone.replaceAll('/','-')+'.png')});
 await page.locator('[data-library-open="catalog:'+ids[31]+'"]').click();await page.waitForFunction(()=>document.querySelector('.library-date time')?.dateTime==='2026-12-18');await page.keyboard.press('Escape');assert.equal(await page.locator('[data-library-open]').first().getAttribute('data-library-open'),'catalog:'+ids[31]);assert.equal(await page.locator('.library-card').count(),32);
 const title=await page.locator('[data-library-open]').first().locator('strong').textContent();await page.locator('#library-query').fill(title);assert.deepEqual(await dates(),['2026-12-18']);await page.locator('#library-clear').click();
 await page.locator('[data-library-mode="liked"]').click();await page.waitForFunction(()=>document.querySelector('#library-subtitle').textContent.includes('좋아요'));assert.deepEqual(await dates(),['2026-12-16','2026-12-15'],'viewing a photo does not move its like date');
 for(const id of ids.slice(0,8)){await page.locator('#library [data-like-key="catalog:'+id+'"]').click();await page.waitForFunction(key=>!document.querySelector('#library [data-like-key="'+key+'"]'),'catalog:'+id)}
 assert.deepEqual(await dates(),['2026-12-15'],'empty day headings disappear when their final like is removed');
 await page.locator('[data-library-mode="all"]').click();await page.waitForFunction(()=>document.querySelector('#library-grid').dataset.timeline==='false');assert.equal(await page.locator('.library-date').count(),0,'relevance search has no chronological headers');
 await page.close();
 }
 assert.deepEqual(errors,[]);assert.equal(writes,0);console.log(JSON.stringify({passed:true,zones:2,chronologicalGroups:true,pagination:true,revisitMovesDate:true,likeDateIndependent:true,filteredDates:true,emptyDateRemoved:true,searchUnchanged:true,externalWrites:writes,errors}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});
