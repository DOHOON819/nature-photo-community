/* Local fixtures only: no real photo, comment or follow is published. */
const {chromium}=require(process.env.NATURE_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file))}catch{res.writeHead(404).end()}});
const posts=Array.from({length:30},(_,i)=>({number:i+1,title:'관찰 '+(i+1),created_at:'2026-12-16T10:00:00Z',user:{login:'observer'},body:'<!-- nature-photo:Plants -->\n<!-- nature-group:ferns -->\n![photo](https://github.com/user-attachments/assets/mock)'}));
let browser,writes=0;const errors=[];
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true,executablePath:process.env.NATURE_BROWSER});const url='http://127.0.0.1:'+server.address().port;
 for(const width of [390,1024])for(const layout of ['grid','list'])for(const source of ['discover','following','channel']){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(layout=>{localStorage.setItem('nature-photo-layout-v1',layout);localStorage.setItem('nature-following-v1',JSON.stringify(['observer']))},layout);
  await page.route('https://api.github.com/**',route=>{if(route.request().method()!=='GET'){writes++;return route.abort()}if(route.request().url().includes('/comments'))return route.fulfill({json:[{id:100,user:{login:'commenter'},body:'관찰 댓글',created_at:'2026-12-16T10:00:00Z'}]});const creator=new URL(route.request().url()).searchParams.get('creator');return route.fulfill({json:creator?posts.filter(p=>p.user.login===creator):posts})});
  await page.route('https://github.com/user-attachments/**',route=>route.fulfill({contentType:'image/jpeg',body:fs.readFileSync(path.join(root,'assets/species/82574.jpg'))}));
  await page.goto(url+'/#observations');await page.waitForFunction(()=>document.querySelectorAll('#feed .card').length===30);
  await page.locator('#public-query').fill('관찰');await page.locator('#public-category').selectOption('ferns');
  await page.locator('#feed img').evaluateAll(es=>Promise.all(es.map(img=>{img.loading='eager';return img.decode()})));
  if(source==='following'){await page.locator('#journal-following').click();await page.waitForFunction(()=>document.querySelectorAll('#feed .card').length===30)}
  if(source==='channel'){await page.locator('#feed .observer-link').first().click();await page.waitForFunction(()=>document.querySelectorAll('.channel-entry').length===30)}
  const region=source==='channel'?'#channel-head':'#feed';
  await page.locator(region+' img').evaluateAll(es=>Promise.all(es.map(img=>{img.loading='eager';return img.decode()})));
  const geometry=selector=>page.locator(selector).evaluate(e=>{const card=e.closest('[data-post-id],.channel-entry'),photo=card.querySelector('[data-public-photo]').getBoundingClientRect(),title=card.querySelector('.post-heading,.channel-entry-notes h3').getBoundingClientRect(),nav=document.querySelector('.mobile-nav');return{scroll:scrollY,top:card.getBoundingClientRect().top,photoTop:photo.top,photoBottom:photo.bottom,titleBottom:title.bottom,focusTop:e.getBoundingClientRect().top,focusBottom:e.getBoundingClientRect().bottom,upper:document.querySelector('.journal-tabs').getBoundingClientRect().bottom,lower:getComputedStyle(nav).display==='none'?innerHeight:nav.getBoundingClientRect().top}});
  const order=await page.locator(region+' [data-public-photo]').evaluateAll(es=>es.map(e=>Number(e.dataset.publicPhoto)));
  for(const kind of (layout==='grid'||source==='channel'?['photo','comments']:['photo']))for(const steps of [0,1,4,-4]){
   const selector=region+' [data-public-'+kind+'="15"]',origin=page.locator(selector);await origin.scrollIntoViewIfNeeded();const before=await geometry(selector);await origin.click();await page.waitForSelector('#public-viewer[open]');
   for(let i=0;i<Math.abs(steps);i++)await page.locator(steps<0?'#public-viewer-prev':'#public-viewer-next').click();await page.locator('#public-viewer-close').click();const id=order[order.indexOf(15)+steps];
   await page.waitForFunction(({kind,id})=>document.activeElement?.getAttribute('data-public-'+kind)===String(id)&&document.querySelector('#public-viewer').childElementCount===0,{kind,id},{timeout:5000}).catch(async e=>{throw Error(JSON.stringify({width,layout,source,kind,steps,active:await page.evaluate(()=>document.activeElement.outerHTML),viewer:await page.locator('#public-viewer').getAttribute('open')})+' '+e.message)});const after=await geometry(region+' [data-public-'+kind+'="'+id+'"]');
   if(steps===0)assert.ok(Math.abs(after.top-before.top)<3,'same photo position '+JSON.stringify({width,layout,source,kind,before,after}));
   else if(kind==='photo'){assert.ok(after.photoTop>=after.upper,'photo clears sticky navigation '+JSON.stringify({width,layout,source,after}));assert.ok(after.titleBottom<=after.lower,'title remains visible '+JSON.stringify({width,layout,source,after}))}
   else{assert.ok(after.focusTop>=after.upper,'comment control clears header');assert.ok(after.focusBottom<=after.lower,'comment control clears bottom navigation')}
  }
  {const photo=page.locator(region+' [data-public-photo="15"]');await photo.scrollIntoViewIfNeeded();await photo.click();await page.setViewportSize({width:width===390?1024:390,height:844});await page.locator('#public-viewer-close').click();await page.waitForFunction(()=>document.activeElement?.dataset.publicPhoto==='15'&&document.querySelector('#public-viewer').childElementCount===0);const changed=await geometry(region+' [data-public-photo="15"]');assert.ok(changed.photoTop>=changed.upper&&changed.titleBottom<=changed.lower,'resize keeps photo and title visible '+JSON.stringify({width,layout,source,changed}));await page.setViewportSize({width,height:844})}
  if(source==='discover'){assert.equal(await page.locator('#public-query').inputValue(),'관찰');assert.equal(await page.locator('#public-category').inputValue(),'ferns')}
  if(process.env.NATURE_TEST_OUTPUT&&source==='discover'&&layout==='grid'){fs.mkdirSync(process.env.NATURE_TEST_OUTPUT,{recursive:true});await page.screenshot({path:path.join(process.env.NATURE_TEST_OUTPUT,'viewer-return-'+width+'.png')})}
  await context.close();
 }
 assert.deepEqual(errors,[]);assert.equal(writes,0);console.log(JSON.stringify({passed:true,widths:[390,1024],layouts:['grid','list'],sources:['discover','following','channel'],samePhotoPosition:true,lastPhotoAndTitleVisible:true,commentReturn:true,resizeBothDirections:true,externalWrites:writes,errors}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});
