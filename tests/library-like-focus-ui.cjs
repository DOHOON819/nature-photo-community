/* Disposable likes and mocked photos; no public writes. */
const {chromium}=require(process.env.NATURE_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'..'),output=process.env.NATURE_TEST_OUTPUT||path.join(root,'test-output'),types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file))}catch{res.writeHead(404).end()}});
let browser,writes=0;const errors=[];
(async()=>{
 fs.mkdirSync(output,{recursive:true});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true,executablePath:process.env.NATURE_BROWSER});const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),base=process.env.NATURE_SITE_URL||'http://127.0.0.1:'+server.address().port;

 page.on('pageerror',e=>errors.push(e.message));
 const posts=[1,2,3].map(number=>({number,title:'고사리 기록 '+number,user:{login:'observer'},body:'<!-- nature-photo:Plants --><!-- nature-group:ferns -->![photo](https://github.com/user-attachments/assets/mock)'}));
 await page.route('https://api.github.com/**',r=>{if(r.request().method()!=='GET'){writes++;return r.abort()}return r.fulfill({json:posts})});
 await page.route('https://github.com/user-attachments/**',r=>r.fulfill({contentType:'image/jpeg',body:fs.readFileSync(path.join(root,'assets/species/82574.jpg'))}));
 for(const width of [320,390,1024])for(const locale of ['ko','ja','ar']){
  await page.setViewportSize({width,height:844});await page.goto(base+'/?v=journal142#observations');await page.locator('#feed .organism-like').first().waitFor();await page.locator('#lang').selectOption(locale,{force:true});
  for(const key of ['public:1','public:2','public:3']){await page.locator('#feed [data-like-key="'+key+'"]').click();await page.waitForFunction(key=>document.querySelector('#feed [data-like-key="'+key+'"]').getAttribute('aria-pressed')==='true',key)}
  await page.evaluate(()=>location.hash='#library/liked');await page.waitForFunction(()=>document.querySelectorAll('#library-grid .library-card').length===3);await page.locator('#library-source').selectOption('public');await page.locator('#library-category').selectOption('ferns');await page.locator('#library-query').fill('기록');
  const keys=await page.locator('#library-grid [data-like-key]').evaluateAll(es=>es.map(e=>e.dataset.likeKey));
  const keepFilters=async()=>{assert.equal(await page.locator('#library-source').inputValue(),'public');assert.equal(await page.locator('#library-category').inputValue(),'ferns');assert.equal(await page.locator('#library-query').inputValue(),'기록')};
  await page.locator('#library-grid [data-like-key="'+keys[1]+'"]').focus();await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelectorAll('#library-grid .library-card').length===2);assert.equal(await page.evaluate(()=>document.activeElement.dataset.likeKey),keys[2],'removing a middle favourite keeps focus on its next neighbour');await keepFilters();
  await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelectorAll('#library-grid .library-card').length===1);assert.equal(await page.evaluate(()=>document.activeElement.dataset.likeKey),keys[0],'removing the last favourite focuses the previous card');await keepFilters();
  await page.keyboard.press('Space');await page.waitForFunction(()=>document.querySelectorAll('#library-grid .library-card').length===0);assert.equal(await page.evaluate(()=>document.activeElement.id),'library-query');await keepFilters();
  await page.evaluate(()=>location.hash='#library/recent');await page.waitForFunction(()=>document.querySelector('[data-library-mode="recent"]').getAttribute('aria-pressed')==='true');assert.equal(await page.locator('#library-grid .library-card').count(),0,'removing likes does not mark photographs as viewed');
  await page.evaluate(()=>location.hash='#library/liked');await page.reload();await page.waitForFunction(()=>document.body.dataset.view==='library');assert.equal(await page.locator('#library-grid .library-card').count(),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 }
 assert.deepEqual(errors,[]);assert.equal(writes,0);console.log(JSON.stringify({passed:true,locales:3,widths:3,middleMovesToNext:true,lastMovesToPrevious:true,emptyMovesToSearch:true,filtersPreserved:true,likesPersisted:true,noHistoryWrites:true,externalWrites:writes,errors}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});
