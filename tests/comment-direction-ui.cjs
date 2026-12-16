/* Fixture reads only; no public post or comment is submitted. */
const {chromium}=require(process.env.NATURE_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'..'),output=process.env.NATURE_TEST_OUTPUT||path.join(root,'test-output'),types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file))}catch{res.writeHead(404).end()}});
let browser,writes=0;const errors=[];
(async()=>{
 fs.mkdirSync(output,{recursive:true});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true,executablePath:process.env.NATURE_BROWSER});const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),base=process.env.NATURE_SITE_URL||'http://127.0.0.1:'+server.address().port;
 const post={number:1,title:'고사리 관찰',user:{login:'forest-observer'},body:'<!-- nature-photo:Plants --><!-- nature-group:ferns -->![photo](https://github.com/user-attachments/assets/mock)'};
 const samples=[['🌿 هذه أوراق جميلة! (2026)\nتفاصيل النبات واضحة.','rtl'],['🌿 잎의 모양이 잘 보이네요! (2026)\n다음 관찰도 궁금합니다.','ltr'],['葉の形がよく見えます。 (2026)','ltr'],['<img src=x onerror=alert(1)> & observation','ltr']];
 const comments=samples.map(([body],i)=>({id:i+1,user:{login:'forest-reader-'+i},body,created_at:'2026-12-17T10:00:00Z'}));
 page.on('pageerror',e=>errors.push(e.message));await page.route('https://api.github.com/**',r=>{if(r.request().method()!=='GET'){writes++;return r.abort()}return r.fulfill({json:r.request().url().includes('/comments')?comments:[post]})});await page.route('https://github.com/user-attachments/**',r=>r.fulfill({contentType:'image/jpeg',body:fs.readFileSync(path.join(root,'assets/species/82574.jpg'))}));
 await page.addInitScript(()=>localStorage.setItem('nature-photo-layout-v1','list'));
 await page.goto(base+'/?v=journal145#observations');await page.locator('#feed .comments summary').click();await page.waitForFunction(()=>document.querySelectorAll('#feed .comment').length===4);
 const locales=await page.locator('#lang option').evaluateAll(es=>es.map(e=>e.value));
 for(const scope of ['#feed','#public-viewer']){
  if(scope==='#public-viewer'){await page.locator('[data-public-photo="1"]').click();await page.locator('#public-viewer-comments').click();await page.waitForFunction(()=>document.querySelectorAll('#public-viewer .comment').length===4)}
  for(const width of [320,390,768,1024]){await page.setViewportSize({width,height:844});for(const locale of locales){
   await page.locator('#lang').selectOption(locale,{force:true});
   const values=await page.locator(scope+' .comment').evaluateAll(es=>es.map(e=>({text:e.querySelector('p').textContent,dir:getComputedStyle(e.querySelector('p')).direction,children:e.querySelector('p').childElementCount,authorDir:getComputedStyle(e.querySelector('.comment-author strong')).direction,href:e.querySelector('.comment-author').getAttribute('href'),overflow:e.scrollWidth>e.clientWidth+1})));
   for(let i=0;i<samples.length;i++){assert.equal(values[i].text,samples[i][0]);assert.equal(values[i].dir,samples[i][1],scope+' '+width+' '+locale+' comment '+i);assert.equal(values[i].children,0);assert.equal(values[i].authorDir,'ltr');assert.equal(values[i].href,'#channel/forest-reader-'+i);assert.equal(values[i].overflow,false)}
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   if(width===390&&['ko','ar','ja'].includes(locale)){await page.locator(scope+' .comment-list').evaluate(e=>{e.scrollTop=0;e.scrollIntoView({block:'center',behavior:'instant'})});await page.screenshot({path:path.join(output,scope.slice(1)+'-'+locale+'.png')})}
  }}
 }
 assert.deepEqual(errors,[]);assert.equal(writes,0);console.log(JSON.stringify({passed:true,locales:50,widths:4,surfaces:2,contentDirection:true,authorDirection:true,literalText:true,externalWrites:writes}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});
