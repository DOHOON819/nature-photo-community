/* Read-only fixtures and disposable browser storage. No public writes. */
const {chromium}=require(process.env.NATURE_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'..'),output=process.env.NATURE_TEST_OUTPUT||path.join(root,'test-output'),types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file))}catch{res.writeHead(404).end()}});
let browser,writes=0;const errors=[];
(async()=>{
 fs.mkdirSync(output,{recursive:true});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true,executablePath:process.env.NATURE_BROWSER});const base='http://127.0.0.1:'+server.address().port;
 for(const width of [390,1024])for(const locale of ['ko','ja','ar']){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:width===390?'no-preference':'reduce'}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(locale=>localStorage.setItem('lang',locale),locale);
  await page.route('https://api.github.com/**',route=>{if(route.request().method()!=='GET'){writes++;return route.abort()}return route.fulfill({json:[]})});
  await page.goto(base+'/#guide/ferns');await page.waitForFunction(()=>document.querySelectorAll('#catalog-grid .specimen').length===24);
  await page.locator('#guide-query').fill('a');await page.locator('#more-catalog').click();await page.locator('#more-catalog').click();assert.equal(await page.locator('#catalog-grid .specimen').count(),72);
  const suffix=width===390?'-mobile':'',photo=page.locator('#catalog-grid [data-photo]').nth(50),id=await photo.getAttribute('data-photo');
  const position=()=>photo.evaluate(e=>e.closest('article').getBoundingClientRect().top);
  async function returned(top){
   await page.waitForFunction(()=>document.body.dataset.view==='guide');
   assert.equal(await page.locator('#guide-query').inputValue(),'a');assert.equal(await page.locator('#catalog-grid .specimen').count(),72);assert.equal(await page.locator('#groups [aria-pressed="true"]').getAttribute('data-group'),'ferns');
   await page.waitForFunction(({id,top})=>Math.abs(document.querySelector('#catalog-grid [data-photo="'+id+'"]').closest('article').getBoundingClientRect().top-top)<3,{id,top},{timeout:5000}).catch(async e=>{throw Error(JSON.stringify({width,locale,id,top,after:await position(),state:await page.evaluate(()=>({hash:location.hash,scroll:scrollY,focus:document.activeElement.outerHTML}))})+' '+e.message)});await page.waitForFunction(()=>!!document.activeElement.closest('#catalog-grid'));
  }
  for(const destination of ['library','community','discover','search']){
   await photo.scrollIntoViewIfNeeded();const top=await position();await page.locator(destination==='search'?'#global-search':'#'+destination+'-nav'+suffix).click();await page.locator('#guide-nav'+suffix).click();await returned(top);
  }
  for(let rapid=0;rapid<3;rapid++){await photo.scrollIntoViewIfNeeded();const top=await position();await page.locator('#library-nav'+suffix).click();await page.goBack();await returned(top)}
  await photo.scrollIntoViewIfNeeded();const searchTop=await position();await page.locator('#global-search').click();await page.goBack();await returned(searchTop);await page.goForward();await page.waitForFunction(()=>document.body.dataset.view==='library');await page.goBack();await returned(searchTop);
  // A manual scroll cancels late corrections; later visits remember the new position.
  await page.evaluate(()=>{window.dispatchEvent(new WheelEvent('wheel',{deltaY:-800,bubbles:true}));scrollTo({top:0,behavior:'instant'});const spacer=document.createElement('div');spacer.style.cssText='height:120px;grid-column:1/-1';document.querySelector('#catalog-grid').prepend(spacer)});await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>scrollY),0);
  await page.locator('#library-nav'+suffix).click();await page.goBack();await page.waitForFunction(()=>document.body.dataset.view==='guide'&&scrollY===0);assert.equal(await page.locator('#guide-query').inputValue(),'a');
  await photo.scrollIntoViewIfNeeded();const before=await position();await page.locator('#library-nav'+suffix).click();await page.goBack();await returned(before);
  const anchor=await page.evaluate(()=>({id:document.activeElement.dataset.photo,top:document.activeElement.closest('article').getBoundingClientRect().top}));
  await page.evaluate(()=>{const spacer=document.createElement('div');spacer.style.cssText='height:100px;grid-column:1/-1';document.querySelector('#catalog-grid').prepend(spacer)});
  await page.waitForFunction(({id,top})=>Math.abs(document.querySelector('#catalog-grid [data-photo="'+id+'"]').closest('article').getBoundingClientRect().top-top)<3,anchor);
  await page.locator('#library-nav'+suffix).click();await page.setViewportSize({width:width===390?1024:390,height:844});await page.locator('#guide-nav'+(width===390?'':'-mobile')).click();
  await page.waitForFunction(()=>{const card=document.activeElement.closest('#catalog-grid article');return card&&Math.abs(card.getBoundingClientRect().top-document.querySelector('.header').getBoundingClientRect().bottom-12)<3});assert.equal(await page.locator('#catalog-grid .specimen').count(),72);
  await page.setViewportSize({width,height:844});await page.locator('#discover-nav'+suffix).click();await page.locator('[data-discovery-group="ferns"]').click();await page.waitForFunction(()=>document.body.dataset.view==='guide');assert.equal(await page.locator('#guide-query').inputValue(),'','explicit category shortcut opens its full collection');assert.equal(await page.locator('#catalog-grid .specimen').count(),24);assert.match(await page.locator('#result-count').textContent(),/75/);
  await page.locator('#guide-query').fill('no-species-matches-this');await page.locator('#library-nav'+suffix).click();await page.goBack();await page.waitForFunction(()=>document.body.dataset.view==='guide');assert.equal(await page.locator('#guide-query').inputValue(),'no-species-matches-this');assert.equal(await page.locator('#catalog-grid .specimen').count(),0);assert.equal(await page.locator('#catalog-status').isVisible(),true);
  await page.reload();await page.waitForFunction(()=>document.querySelectorAll('#catalog-grid .specimen').length===24);assert.equal(await page.locator('#guide-query').inputValue(),'','reload starts a new session');assert.equal(await page.locator('#groups [aria-pressed="true"]').getAttribute('data-group'),'ferns');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);if(locale==='ko'){await page.locator('#guide-query').fill('a');await page.locator('#more-catalog').click();await page.locator('#catalog-grid [data-photo]').nth(30).scrollIntoViewIfNeeded();await page.locator('#library-nav'+suffix).click();await page.goBack();await page.waitForFunction(()=>!!document.activeElement.closest('#catalog-grid'));await page.screenshot({path:path.join(output,'guide-navigation-'+width+'.png')})}
  await context.close();
 }
 assert.deepEqual(errors,[]);assert.equal(writes,0);console.log(JSON.stringify({passed:true,widths:[390,1024],locales:['ko','ja','ar'],destinations:['library','notebook','discover','search'],browserBack:true,browserForward:true,rapidReturns:true,searchAndPagination:true,manualScroll:true,lateLayout:true,resize:true,motionPreferences:['no-preference','reduce'],freshCategoryShortcut:true,emptySearch:true,sessionOnly:true,externalWrites:writes,errors}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});
