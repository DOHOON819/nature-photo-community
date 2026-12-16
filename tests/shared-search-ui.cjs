/* Disposable browser data and mock GitHub reads. No public writes. */
const {chromium}=require(process.env.NATURE_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'..'),output=process.env.NATURE_TEST_OUTPUT||path.join(root,'test-output'),types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file))}catch{res.writeHead(404).end()}});
let browser,writes=0;const errors=[];
(async()=>{
 fs.mkdirSync(output,{recursive:true});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true,executablePath:process.env.NATURE_BROWSER});const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),base='http://127.0.0.1:'+server.address().port;
 page.on('pageerror',e=>errors.push(e.message));
 let searches=0,failSecond=true,releaseSlow;
 const issue=(number,title)=>({number,title,user:{login:'forest-author'},body:'<!-- nature-photo:Plants -->\n<!-- nature-group:ferns -->\n![photo](https://github.com/user-attachments/assets/mock)'});
 await page.route('https://api.github.com/**',async route=>{
  if(route.request().method()!=='GET'){writes++;return route.abort()}
  const url=new URL(route.request().url());
  if(url.pathname==='/search/issues'){
   searches++;assert.match(url.searchParams.get('q'),/^repo:DOHOON819\/nature-photo-community is:issue is:open in:title,body /);
   if(url.searchParams.get('q').includes('"slow"')){await new Promise(resolve=>releaseSlow=resolve);return route.fulfill({json:{items:[issue(99,'slow fern')],total_count:1}}).catch(()=>{})}
   if(url.searchParams.get('page')==='2'&&failSecond){failSecond=false;return route.fulfill({status:403,json:{message:'Rate limit'}})}
   return route.fulfill({json:{items:url.searchParams.get('page')==='1'?[issue(30,'고사리 fern 오래된 사진')]:[issue(30,'고사리 fern 오래된 사진'),issue(31,'고사리 fern 다른 기록')],total_count:21,incomplete_results:false}})
  }
  return route.fulfill({json:url.pathname.endsWith('/comments')?[]:[issue(1,'새로운 moss')]})
 });
 await page.route('https://github.com/user-attachments/**',route=>route.fulfill({contentType:'image/jpeg',body:fs.readFileSync(path.join(root,'assets/species/82574.jpg'))}));
 await page.goto(base+'/#observations');await page.waitForSelector('#feed [data-post-id="1"]');
 await page.locator('#public-query').fill('fern');assert.equal(searches,0);assert.equal(await page.locator('#feed .card').count(),0);
 await page.locator('#public-search-submit').click();await page.waitForSelector('#feed [data-post-id="30"]');assert.equal(searches,1);assert.equal(await page.locator('#feed-refresh').isVisible(),false,'remote search uses its own submit control');assert.match(await page.locator('#public-search-scope').textContent(),/공유 사진 검색/);
 await page.locator('#more-posts').click();await page.waitForSelector('.feed-error');assert.equal(await page.locator('#feed .card').count(),1);assert.match(await page.locator('#more-posts').textContent(),/다시/);
 await page.locator('#more-posts').click();await page.waitForSelector('#feed [data-post-id="31"]');assert.equal(await page.locator('#feed .card').count(),2);assert.equal(await page.locator('#more-posts').isVisible(),false);
 await page.locator('#feed [data-public-photo="30"]').click();assert.match(await page.locator('#public-viewer-title').textContent(),/오래된/);await page.locator('#public-viewer-like').click();await page.waitForFunction(()=>document.querySelector('#public-viewer-like').getAttribute('aria-pressed')==='true');await page.keyboard.press('Escape');
 await page.locator('#feed [data-post-id="30"] .observer-link').click();await page.waitForSelector('#channel-back');await page.locator('#channel-back').click();await page.waitForSelector('#feed [data-post-id="30"]');assert.equal(await page.locator('#public-query').inputValue(),'fern');
 const locales=await page.locator('#lang option').evaluateAll(es=>es.map(e=>e.value));
 for(const width of [320,390,1024,1440]){await page.setViewportSize({width,height:844});for(const locale of locales){await page.locator('#lang').selectOption(locale,{force:true});assert.ok(await page.locator('#public-search-submit').getAttribute('aria-label'));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'overflow '+width+' '+locale)}await page.locator('#lang').selectOption('ko',{force:true});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(output,'shared-search-'+width+'.png')})}
 await page.setViewportSize({width:390,height:844});await page.locator('#public-query').fill('slow');await page.locator('#public-query').press('Enter');await page.waitForFunction(()=>document.querySelector('#feed').getAttribute('aria-busy')==='true');await page.locator('#public-reset').click();releaseSlow();await page.waitForTimeout(200);assert.equal(await page.locator('#feed [data-post-id="99"]').count(),0);assert.equal(await page.locator('#feed [data-post-id="1"]').count(),1);assert.equal(await page.locator('#feed-refresh').isVisible(),true);
 await page.locator('#library-nav-mobile').click();await page.waitForSelector('[data-library-open="public:30"]');await page.locator('[data-library-mode="liked"]').click();await page.waitForSelector('[data-library-open="public:30"]');const count=searches;await page.locator('#library-query').fill('private search');assert.equal(searches,count,'library query stays local');await page.reload();await page.locator('#library-query').fill('');await page.waitForSelector('[data-library-open="public:30"]');
 assert.deepEqual(errors,[]);assert.equal(writes,0);console.log(JSON.stringify({passed:true,explicitSearch:true,pagination:true,retry:true,cancel:true,channelReturn:true,libraryPersistence:true,locales:50,widths:4,externalWrites:writes}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});
