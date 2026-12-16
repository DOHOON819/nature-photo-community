/* Local-only UI regression: GitHub requests are mocked; nothing is published. */
const {chromium}=require(process.env.NATURE_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const output=process.env.NATURE_TEST_OUTPUT||path.join(root,'test-output');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'catalog.json'),'utf8'));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file=path.resolve(root,'.'+(name==='/'?'/index.html':name));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
  try{res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file))}catch{res.writeHead(404).end()}
});
let browser;
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.NATURE_BROWSER});
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const errors=[];let mode='posts',commentMode='normal',channelGallery=false,channelFail=false,filterPageFail=false,followTitle='지난 숲의 기록',requests=0,writes=0;const commentPages=[];let commentGate=null;
  await context.route('https://api.github.com/**',async route=>{
    requests++;
    if(route.request().method()!=='GET'){writes++;return route.abort()}
    if(mode==='error')return route.fulfill({status:503,body:'unavailable'});
    if(route.request().url().includes('/comments')){
      if(commentGate)await commentGate;
      const commentPage=Number(new URL(route.request().url()).searchParams.get('page'));commentPages.push(commentPage);
      if(commentMode==='page-error'&&commentPage===2)return route.fulfill({status:503,body:'unavailable'});
      if(commentMode==='refresh-error'&&commentPage===1)return route.fulfill({status:503,body:'unavailable'});
      const first=[{id:101,user:{login:'observer'},created_at:'2026-12-01T12:00:00Z',body:'잎 모양이 멋져요.'},{id:102,user:{login:'visitor'},created_at:'2026-12-02T12:00:00Z',body:'<img src=x onerror=alert(1)>'}];
      if(commentMode.startsWith('changed'))return route.fulfill({json:[{...first[0],body:'수정한 관찰 댓글입니다.'},{id:104,user:{login:'visitor'},created_at:'2026-12-04T12:00:00Z',body:'새 댓글을 확인했어요.'},...(commentMode==='changed-again'?[{id:105,user:{login:'nature-observer-with-a-long-name-123456'},created_at:'2026-12-05T12:00:00Z',body:'돌아온 뒤에도 새 기록을 읽을 수 있어요.'}]:[])]});
      return route.fulfill({json:commentPage===1?first:[first[1],{id:103,user:{login:'nature-observer-with-a-long-name-123456'},created_at:'2026-12-03T12:00:00Z',body:'잎 뒷면도 관찰해 보고 싶어요.'}],headers:commentPage===1?{'access-control-expose-headers':'link',link:'<https://api.github.com/repos/DOHOON819/nature-photo-community/issues/7/comments?page=2>; rel="next"'}:{}});
    }
    const posts=[{number:7,created_at:'2026-12-16T10:00:00Z',title:'고사리 관찰',user:{login:'nature-test'},body:'<!-- nature-photo:Plants -->\n<!-- nature-group:ferns -->\n<!-- description:start -->직접 관찰한 잎입니다.<!-- description:end -->\n![fern](https://github.com/user-attachments/assets/mock-fern)'}];
    if(mode==='anonymous')posts[0].body+='\n<!-- nature-author:'+encodeURIComponent(JSON.stringify({v:1,nickname:'',anonymous:true,entryId:null}))+' -->';
    const query=new URL(route.request().url()).searchParams;
    if(mode==='filter'){
      const make=(id,title,category,group,author,nickname='',anonymous=false)=>({number:id,title,created_at:'2026-12-16T10:00:00Z',user:{login:author},body:'<!-- nature-photo:'+category+' -->\n'+(group?'<!-- nature-group:'+group+' -->\n':'')+'<!-- nature-author:'+encodeURIComponent(JSON.stringify({v:1,nickname,anonymous,entryId:null}))+' -->\n<!-- description:start -->숲의 잎과 꽃<!-- description:end -->\n![photo](https://github.com/user-attachments/assets/mock-fern)'});
      const first=[make(201,'숲의 고사리','Plants','ferns','forest-observer','잎의 기록'),make(202,'나비','Insects',null,'garden-observer'),make(203,'담장의 고사리','Plants','ferns','private-observer','',true),make(204,'고양이','Mammals',null,'animal-observer')];
      if(query.has('creator'))return route.fulfill({json:first.filter(p=>p.user.login===query.get('creator'))});
      if(query.get('page')==='2'&&filterPageFail)return route.fulfill({status:503,body:'unavailable'});
      return route.fulfill({json:query.get('page')==='2'?[first[0],make(205,'새 고사리','Plants','ferns','forest-observer','잎의 기록')]:first,headers:query.get('page')!=='2'?{'access-control-expose-headers':'link',link:'<https://api.github.com/repos/DOHOON819/nature-photo-community/issues?page=2>; rel="next"'}:{}});
    }
    if(channelGallery&&query.has('creator')){
      const record=(id,group,title)=>({...posts[0],number:id,user:{login:query.get('creator')},title,body:posts[0].body.replace('nature-group:ferns','nature-group:'+group)});
      if(query.get('page')==='2'&&channelFail)return route.fulfill({status:503,body:'unavailable'});
      return route.fulfill({json:query.get('page')==='1'?[record(8,'ferns','지난 숲의 기록'),record(9,'flowering','꽃의 기록')]:[record(8,'ferns','지난 숲의 기록'),record(10,'ferns','새 고사리 기록'),record(11,'insects','곤충 기록')],headers:query.get('page')==='1'?{'access-control-expose-headers':'link',link:'<https://api.github.com/repos/DOHOON819/nature-photo-community/issues?page=2>; rel="next"'}:{}});
    }
    const channelPosts=new URL(route.request().url()).searchParams.has('creator')?[{...posts[0],number:8,user:{login:new URL(route.request().url()).searchParams.get('creator')},title:followTitle,created_at:'2026-10-01T12:00:00Z'}]:posts;return route.fulfill({json:mode==='empty'?[]:channelPosts});
  });
  await context.route('https://github.com/user-attachments/**',route=>route.fulfill({contentType:'image/jpeg',body:fs.readFileSync(path.join(root,'assets/species/82574.jpg'))}));
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url+'/');await page.waitForSelector('#feed .card');
  assert.equal(await page.locator('#journal-discover').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('#discover-nav').getAttribute('aria-current'),'page');
  assert.equal(await page.locator('#community h1').textContent(),'모두의 관찰');
  assert.equal(await page.locator('#discover-reference').isVisible(),false);
  assert.ok(await page.locator('#feed .public-photo').first().evaluate(e=>e.getBoundingClientRect().top<400));
  await page.locator('#feed .public-photo img').first().evaluate(e=>e.decode());
  await page.screenshot({path:path.join(output,'public-home-desktop.png')});
  assert.equal(await page.locator('#public-grid-view').getAttribute('aria-pressed'),'true');
  await page.locator('#public-list-view').click();assert.equal(await page.locator('#public-list-view').getAttribute('aria-pressed'),'true');
  await page.goto(url+'/#community');await page.waitForSelector('#feed .card');assert.equal(await page.locator('#journal-discover').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('body').getAttribute('data-photo-layout'),'list');
  await page.goto(url+'/#guide');await page.waitForFunction(()=>document.querySelectorAll('.specimen').length===24);
  await page.locator('#hero-large img').evaluate(img=>img.decode());
  assert.equal(await page.locator('#total-count').textContent(),'975');
  assert.equal(await page.locator('video,iframe').count(),0);
  await page.screenshot({path:path.join(output,'desktop.png')});
  assert.equal(await page.locator('#kingdoms .selected').getAttribute('data-kingdom'),'All');assert.match(await page.locator('#result-count').textContent(),/^975 /);
  const overviewIds=await page.locator('#catalog-grid [data-photo]').evaluateAll(es=>es.map(e=>Number(e.dataset.photo)));
  assert.deepEqual(overviewIds.slice(0,3).map(id=>catalog.find(p=>p.id===id).kingdom),['Plants','Animals','Fungi']);
  await page.locator('.photo-button').first().click();assert.equal(await page.locator('#detail .viewer-page-nav span').textContent(),'1 / 975');await page.locator('#detail-next').click();assert.equal(await page.locator('.detail-image').getAttribute('src'),catalog.find(p=>p.id===overviewIds[1]).image);await page.keyboard.press('Escape');
  await page.locator('#more-catalog').click();assert.equal(await page.locator('.specimen').count(),48);assert.deepEqual((await page.locator('#catalog-grid [data-photo]').evaluateAll(es=>es.map(e=>Number(e.dataset.photo)))).slice(0,24),overviewIds);
  const animalSample=catalog.find(p=>p.group==='mammals');await page.locator('#guide-query').fill(animalSample.scientificName);assert.equal(await page.locator('.specimen').count(),1);
  await page.locator('[data-kingdom="Plants"]').click();assert.equal(await page.locator('.specimen').count(),0);assert.equal(await page.locator('#guide-query').inputValue(),animalSample.scientificName);
  await page.locator('[data-kingdom="All"]').click();assert.equal(await page.locator('.specimen').count(),1);await page.locator('#guide-query').fill('');
  await page.locator('#guide-query').evaluate(e=>{e.value='청나래고사리';e.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}))});assert.equal(await page.locator('.specimen').count(),24);await page.locator('#guide-query').dispatchEvent('compositionend');assert.equal(await page.locator('.specimen').count(),1);await page.locator('#guide-query').fill('');
  await page.locator('[data-group="ferns"]').click();
  assert.match(await page.locator('#result-count').textContent(),/75/);
  await page.locator('#more-catalog').click();assert.equal(await page.locator('.specimen').count(),48);
  await page.locator('#more-catalog').click();await page.locator('#more-catalog').click();assert.equal(await page.locator('.specimen').count(),75);assert.equal(await page.locator('#more-catalog').isVisible(),false);
  await page.locator('#guide-query').fill('Matteuccia struthiopteris');assert.equal(await page.locator('.specimen').count(),1);
  await page.locator('.photo-button').click();await page.waitForFunction(()=>document.querySelector('#detail').open);
  assert.equal(await page.locator('.detail-image').evaluate(e=>getComputedStyle(e).objectFit),'contain');
  assert.match(await page.locator('#detail-title').textContent(),/청나래고사리/);assert.equal(await page.locator('#detail-prev').isDisabled(),true);assert.equal(await page.locator('#detail-next').isDisabled(),true);
  assert.ok((await page.locator('.detail-info a').first().getAttribute('href')).startsWith('https://creativecommons.org/'));
  const detailLocales=await page.locator('#lang option').evaluateAll(es=>es.map(e=>e.value));
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:800});
    for(const locale of detailLocales){
      await page.locator('#lang').selectOption(locale,{force:true});
      const layout=await page.locator('#detail').evaluate(e=>{const body=e.querySelector('.detail-layout'),close=e.querySelector('#detail-close');body.scrollTop=body.scrollHeight;const r=close.getBoundingClientRect();return {overflow:e.scrollWidth>e.clientWidth+1||body.scrollWidth>body.clientWidth+1,closeVisible:r.top>=0&&r.bottom<=innerHeight,nextVisible:e.querySelector('#detail-next').getBoundingClientRect().bottom<=innerHeight,fit:getComputedStyle(e.querySelector('.detail-image')).objectFit}});
      assert.equal(layout.overflow,false,'species detail overflow '+width+' '+locale);assert.equal(layout.closeVisible,true,'species close visible '+width+' '+locale);assert.equal(layout.nextVisible,true,'species navigation visible '+width+' '+locale);assert.equal(layout.fit,'contain');
      const naming=await page.locator('#detail').evaluate(e=>{const info=e.querySelector('.detail-info'),scientific=e.querySelector('.detail-photo-caption').textContent,node=info.querySelector('bdi')||info.querySelector('h2');return {occurrences:info.textContent.split(scientific).length-1,labels:info.querySelectorAll('.name-note,.detail-latin-label').length,scientific:node.textContent,expected:scientific,lang:node.lang,dir:node.dir}});assert.equal(naming.occurrences,1,'scientific name appears once in the information panel');assert.equal(naming.labels,1,'scientific label appears once');assert.equal(naming.scientific,naming.expected);assert.equal(naming.lang,'la');assert.equal(naming.dir,'ltr');
    }
    await page.locator('#lang').selectOption('ko',{force:true});await page.locator('.detail-layout').evaluate(e=>e.scrollTop=0);await page.screenshot({path:path.join(output,'species-detail-'+width+'.png')});
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.screenshot({path:path.join(output,'detail-desktop.png')});await page.keyboard.press('Escape');
  assert.equal(await page.locator('#detail').evaluate(e=>e.open),false);
  await page.locator('#guide-query').fill('not-a-known-species');assert.equal(await page.locator('.specimen').count(),0);assert.equal(await page.locator('#catalog-status').isVisible(),true);
  await page.locator('#guide-query').fill('');
  const fernSequence=catalog.filter(p=>p.group==='ferns');
  await page.locator('.photo-button').first().click();assert.equal(await page.locator('#detail .viewer-page-nav span').textContent(),'1 / 75');assert.equal(await page.locator('#detail-prev').isDisabled(),true);
  await page.keyboard.press('ArrowRight');assert.equal(await page.locator('.detail-image').getAttribute('src'),fernSequence[1].image);assert.equal(await page.locator('.detail-actions .primary').getAttribute('href'),fernSequence[1].source);assert.equal(await page.locator('.detail-actions .secondary').getAttribute('href'),fernSequence[1].photoSource);
  for(let i=1;i<24;i++)await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#detail .viewer-page-nav span').textContent(),'25 / 75');await page.keyboard.press('Escape');await page.waitForFunction(id=>document.activeElement.dataset.photo===String(id),fernSequence[24].id);assert.equal(await page.locator('.specimen').count(),48);
  await page.locator('#hero-small-a').click();assert.equal(await page.locator('.detail-image').getAttribute('src'),catalog.find(p=>p.group==='insects').image);assert.equal(await page.locator('#detail .viewer-page-nav span').textContent(),'1 / 75');await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.id==='hero-small-a');assert.equal(await page.locator('.group.selected').getAttribute('data-group'),'ferns');
  await page.setViewportSize({width:390,height:844});await page.locator('.photo-button').first().click();
  const detailTouch=await context.newCDPSession(page);await detailTouch.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  async function swipeDetail(dx,dy=0){
    await page.locator('#detail .detail-layout').evaluate(e=>e.scrollTop=0);const r=await page.locator('.detail-photo-mount').boundingBox(),x=r.x+r.width/2,y=r.y+Math.min(r.height/2,120),points=t=>[{id:1,x:x+dx*t,y:y+dy*t}];
    await detailTouch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(0)});for(const t of [.2,.4,.6,.8,1])await detailTouch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(t)});await detailTouch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(120);
  }
  await swipeDetail(-110);assert.equal(await page.locator('.detail-image').getAttribute('src'),fernSequence[1].image);await swipeDetail(110);assert.equal(await page.locator('.detail-image').getAttribute('src'),fernSequence[0].image);await swipeDetail(10,-100);assert.equal(await page.locator('.detail-image').getAttribute('src'),fernSequence[0].image);
  await page.locator('#lang').selectOption('ar',{force:true});await swipeDetail(110);assert.equal(await page.locator('.detail-image').getAttribute('src'),fernSequence[1].image);await page.locator('#lang').selectOption('ko',{force:true});await page.locator('#detail .detail-layout').evaluate(e=>e.scrollTop=0);await page.screenshot({path:path.join(output,'species-page-navigation-mobile.png')});
  await detailTouch.send('Emulation.setTouchEmulationEnabled',{enabled:false});await detailTouch.detach();await page.keyboard.press('Escape');await page.waitForFunction(id=>document.activeElement.dataset.photo===String(id),fernSequence[1].id);await page.setViewportSize({width:1440,height:1000});
  for(const kingdom of ['Plants','Animals','Fungi']){
    await page.locator('[data-kingdom="'+kingdom+'"]').click();
    const ids=await page.locator('#groups [data-group]').evaluateAll(es=>es.map(e=>e.dataset.group));
    for(const id of ids){await page.locator('[data-group="'+id+'"]').click();assert.equal(await page.locator('.specimen').count(),24);assert.equal(await page.locator('.group.selected').getAttribute('data-group'),id);const mark=await page.locator('.group.selected use').getAttribute('href');assert.equal(await page.locator(mark).count(),1);if(id!=='all')assert.equal(await page.locator('.specimen .group-badge use').first().getAttribute('href'),mark)}
    await page.locator('#groups').screenshot({path:path.join(output,'taxonomy-'+kingdom+'.png')});
  }
  await page.locator('[data-kingdom="Plants"]').click();
  await page.locator('.locale-menu summary').click();await page.locator('#japanese').click();assert.equal(await page.locator('html').getAttribute('lang'),'ja');
  await page.reload();await page.waitForFunction(()=>document.querySelectorAll('.specimen').length===24);assert.equal(await page.locator('html').getAttribute('lang'),'ja');
  await page.locator('.locale-menu summary').click();await page.locator('#korean').click();
  const locales=await page.locator('#lang option').evaluateAll(es=>es.map(e=>e.value));assert.equal(locales.length,50);
  const overflow=[];
  for(const width of [320,390,768,1024]){
    await page.setViewportSize({width,height:900});
    for(const locale of locales){
      await page.locator('.locale-menu summary').click();await page.locator('#lang').selectOption(locale,{force:true});
      if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))overflow.push({width,locale});
    }
  }
  await page.goto(url+'/#notebook');
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:900});
    for(const locale of locales){
      await page.locator('.locale-menu summary').click();await page.locator('#lang').selectOption(locale,{force:true});
      if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))overflow.push({width,locale,view:'notebook'});
    }
  }
  await page.goto(url+'/#guide');
  assert.deepEqual(overflow,[],'localization must not overflow');
  await page.locator('.locale-menu summary').click();await page.locator('#lang').selectOption('ko');
  for(const width of [320,390,700,768,1024,1440,1920]){
    await page.setViewportSize({width,height:900});await page.evaluate(()=>scrollTo(0,0));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'overflow '+width);
    if([320,390,768].includes(width))await page.screenshot({path:path.join(output,'width-'+width+'.png')});
  }
  for(const width of [320,390]){
    await page.setViewportSize({width,height:844});await page.evaluate(()=>scrollTo(0,0));
    const guideLayout=await page.evaluate(()=>({cover:document.querySelector('#hero').getBoundingClientRect().height,photo:document.querySelector('#catalog-grid .photo-frame').getBoundingClientRect().top}));assert.ok(guideLayout.cover<175,'compact mobile guide cover '+width);assert.ok(guideLayout.photo<590,'reference photographs appear near the top '+width+' '+guideLayout.photo);
    for(const locale of ['ko','ar']){
      await page.locator('#lang').selectOption(locale,{force:true});await page.locator('[data-kingdom="Animals"]').click();assert.equal(await page.evaluate(()=>document.activeElement.dataset.kingdom),'Animals');
      for(const group of ['molluscs','birds','insects']){await page.locator('[data-group="'+group+'"]').click();assert.equal(await page.evaluate(()=>document.activeElement.dataset.group),group);const visible=await page.locator('#groups').evaluate(e=>{const r=e.getBoundingClientRect(),b=e.querySelector('[aria-pressed="true"]').getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1});assert.equal(visible,true,'selected taxonomy bookmark remains visible '+locale+' '+group);assert.match(await page.locator('#result-count').textContent(),/75/)}
    }
    await page.locator('#lang').selectOption('ko',{force:true});await page.locator('[data-kingdom="Plants"]').click();await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(output,'compact-guide-'+width+'.png')});
  }
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(output,'mobile.png')});
  await page.locator('#community-nav-mobile').click();await page.locator('#journal-discover').click();await page.waitForSelector('.card');
  assert.equal(await page.locator('#hero').isVisible(),false);assert.equal(await page.locator('#discover-nav-mobile').getAttribute('aria-current'),'page');assert.equal(new URL(page.url()).hash,'#observations');
  await page.locator('.comments summary').click();await page.waitForSelector('.comment');assert.equal(await page.locator('.comment').count(),2);assert.equal(await page.locator('.comment img').count(),0);
  assert.equal(await page.locator('.comment-count').textContent(),'2+');assert.equal(await page.locator('.comment time').count(),2);
  commentMode='page-error';await page.locator('.more-comments').click();await page.waitForSelector('.comment-error');assert.equal(await page.locator('.comment').count(),2,'failed next page preserves earlier comments');assert.equal(await page.locator('.more-comments').isDisabled(),false);const readsAfterError=commentPages.length;await page.evaluate(()=>{const now=Date.now;try{Date.now=()=>now()+20000;window.dispatchEvent(new Event('focus'))}finally{Date.now=now}});await page.waitForFunction(()=>document.querySelector('#feed').getAttribute('aria-busy')==='false');assert.equal(commentPages.length,readsAfterError,'focus does not replace a failed pagination request');assert.equal(await page.locator('.comments').evaluate(e=>e.open),true);assert.equal(await page.locator('.comment-error').isVisible(),true);
  await page.locator('#lang').selectOption('ja',{force:true});assert.equal(await page.locator('.comments').evaluate(e=>e.open),true);assert.equal(await page.locator('.comment-error').isVisible(),true);assert.equal(await page.locator('.comment').count(),2);await page.locator('#lang').selectOption('ko',{force:true});assert.equal(commentPages.length,readsAfterError,'language change does not silently retry failed comments');
  commentMode='normal';await page.locator('.more-comments').click();await page.waitForFunction(()=>document.querySelectorAll('.comment').length===3);assert.deepEqual(commentPages.slice(0,3),[1,2,2]);assert.equal(await page.locator('.comment-count').textContent(),'3');assert.equal(await page.locator('.more-comments').isVisible(),false);
  commentMode='refresh-error';await page.locator('.refresh-comments').click();await page.waitForSelector('.comment-error');assert.equal(await page.locator('.comment').count(),3,'refresh error retains the loaded discussion');assert.equal(commentPages.at(-1),1);assert.equal(await page.locator('.refresh-comments').isDisabled(),false);
  commentMode='changed';await page.locator('.more-comments').click();await page.waitForFunction(()=>document.querySelectorAll('.comment').length===2);assert.equal(commentPages.at(-1),1,'refresh retry returns to page one');assert.match(await page.locator('.comment-list').textContent(),/수정한 관찰 댓글/);assert.match(await page.locator('.comment-list').textContent(),/새 댓글/);assert.doesNotMatch(await page.locator('.comment-list').textContent(),/onerror/);
  commentMode='changed-again';const beforeFocusComments=commentPages.length;await page.locator('.comments').scrollIntoViewIfNeeded();await page.evaluate(()=>{const now=Date.now;try{Date.now=()=>now()+20000;window.dispatchEvent(new Event('focus'));window.dispatchEvent(new Event('focus'))}finally{Date.now=now}});await page.waitForFunction(()=>document.querySelectorAll('.comment').length===3&&document.querySelector('#feed').getAttribute('aria-busy')==='false');assert.equal(commentPages.length,beforeFocusComments+1,'returning to the page refreshes once');assert.equal(await page.locator('.comments').evaluate(e=>e.open),true);commentMode='normal';
  await page.locator('.comment-author').first().click();await page.waitForSelector('#channel-back');assert.equal(new URL(page.url()).hash,'#channel/observer');await page.locator('#channel-back').click();assert.equal(new URL(page.url()).hash,'#observations');assert.equal(await page.locator('.comments').evaluate(e=>e.open),true);assert.equal(await page.locator('.comment').count(),3);
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:900});
    for(const locale of locales){await page.locator('#lang').selectOption(locale,{force:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'comment layout '+width+' '+locale);assert.equal(await page.locator('.comments').evaluate(e=>e.open),true)}
    await page.locator('#lang').selectOption('ko',{force:true});await page.locator('.comments').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,'comments-'+width+'.png')});
  }
  await page.setViewportSize({width:390,height:844});

  await page.screenshot({path:path.join(output,'community-mobile.png')});
  await page.locator('#feed .public-photo').click();await page.waitForSelector('#public-viewer[open]');assert.match(await page.locator('#public-viewer-title').textContent(),/고사리/);assert.equal(await page.locator('#public-viewer-prev').isDisabled(),true);assert.equal(await page.locator('#public-viewer-next').isDisabled(),true);
  const readsBeforeViewerComments=commentPages.length;await page.locator('#public-viewer-comments').click();assert.equal(await page.locator('#public-viewer .comments').evaluate(e=>e.open),true);assert.equal(await page.evaluate(()=>document.activeElement.id),'public-comments-toggle');assert.equal(await page.locator('#public-viewer .comment').count(),3);assert.equal(commentPages.length,readsBeforeViewerComments,'viewer shortcut reuses the loaded discussion');
  commentMode='refresh-error';await page.locator('#public-comments-refresh').click();await page.waitForSelector('#public-viewer .comment-error');assert.equal(await page.locator('#public-viewer .comment').count(),3);assert.equal(await page.locator('#feed .comment').count(),3);
  commentMode='normal';await page.locator('#public-comments-more').click();await page.waitForFunction(()=>document.querySelectorAll('#public-viewer .comment').length===2&&!document.querySelector('#public-viewer .comment-error'));assert.equal(commentPages.at(-1),1);assert.equal(await page.locator('#public-viewer .comment img').count(),0);await page.locator('#public-comments-more').click();await page.waitForFunction(()=>document.querySelectorAll('#public-viewer .comment').length===3);assert.equal(await page.locator('#feed .comment').count(),3);assert.equal(await page.locator('#public-viewer .comment-compose a').getAttribute('href'),'https://github.com/DOHOON819/nature-photo-community/issues/7#new_comment_field');
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:900});
    for(const locale of ['ko','ja','ar']){await page.locator('#lang').selectOption(locale,{force:true});assert.equal(await page.locator('#public-viewer .comments').evaluate(e=>e.open),true);const layout=await page.locator('#public-viewer').evaluate(e=>{const body=e.querySelector('.record-viewer-layout'),next=e.querySelector('#public-viewer-next').getBoundingClientRect();return{overflow:e.scrollWidth>e.clientWidth+1||body.scrollWidth>body.clientWidth+1,next:next.bottom<=innerHeight}});assert.equal(layout.overflow,false);assert.equal(layout.next,true)}
    await page.locator('#lang').selectOption('ko',{force:true});await page.locator('#public-comments-toggle').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,'viewer-comments-'+width+'.png')});
  }
  await page.setViewportSize({width:390,height:844});await page.locator('#public-viewer .comment-author').first().click();await page.waitForSelector('#channel-back');await page.waitForFunction(()=>!document.querySelector('#public-viewer').open&&document.querySelector('#public-viewer').children.length===0);assert.equal(new URL(page.url()).hash,'#channel/observer');await page.locator('#channel-back').click();await page.locator('#feed .public-photo').click();assert.equal(await page.locator('#public-viewer .comments').evaluate(e=>e.open),true);assert.equal(await page.locator('#public-viewer .comment').count(),3);
  await page.locator('#public-viewer-follow').scrollIntoViewIfNeeded();assert.equal(await page.locator('#public-viewer-follow').getAttribute('aria-pressed'),'false');
  await page.evaluate(()=>{window.viewerStorage=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='nature-following-v1')throw new DOMException('Storage full','QuotaExceededError');return window.viewerStorage.call(this,key,value)}});await page.locator('#public-viewer-follow').click();assert.equal(await page.locator('#public-viewer-follow').getAttribute('aria-pressed'),'false');assert.match(await page.locator('#public-follow-error').textContent(),/저장 공간/);assert.equal(await page.locator('#public-follow-error').isVisible(),true);await page.evaluate(()=>{Storage.prototype.setItem=window.viewerStorage;delete window.viewerStorage});
  await page.locator('#public-viewer-follow').scrollIntoViewIfNeeded();const observerScroll=await page.locator('#public-viewer .record-viewer-layout').evaluate(e=>e.scrollTop);await page.locator('#public-viewer-follow').click();assert.equal(await page.locator('#public-viewer-follow').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#public-viewer').evaluate(e=>e.open),true);assert.equal(await page.locator('#public-follow-error').isVisible(),false);assert.equal(await page.evaluate(()=>document.activeElement.id),'public-viewer-follow');assert.ok(await page.locator('#public-viewer .record-viewer-layout').evaluate((e,previous)=>Math.abs(e.scrollTop-Math.min(previous,e.scrollHeight-e.clientHeight))<2,observerScroll));
  await page.screenshot({path:path.join(output,'viewer-subscription-mobile.png')});await page.locator('#public-viewer-follow').click();assert.equal(await page.locator('#public-viewer-follow').getAttribute('aria-pressed'),'false');await page.keyboard.press('Escape');
  assert.equal(await page.locator('#feed .post-follow').getAttribute('aria-pressed'),'false');
  await page.evaluate(()=>{window.nativeFollowStorage=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='nature-following-v1')throw new DOMException('Storage full','QuotaExceededError');return window.nativeFollowStorage.call(this,key,value)}});await page.locator('#feed .post-follow').click();assert.equal(await page.locator('#feed .post-follow').getAttribute('aria-pressed'),'false');assert.match(await page.locator('#journal-status').textContent(),/저장 공간/);await page.evaluate(()=>{Storage.prototype.setItem=window.nativeFollowStorage;delete window.nativeFollowStorage});
  await page.locator('#feed .post-follow').click();assert.equal(await page.locator('#feed .post-follow').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#journal-status').textContent(),'');await page.locator('#feed .post-observer').screenshot({path:path.join(output,'observer-follow-mobile.png')});assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('nature-following-v1'))),['nature-test']);await page.reload();await page.waitForSelector('#feed .post-follow');assert.equal(await page.locator('#feed .post-follow').getAttribute('aria-pressed'),'true');await page.locator('#feed .post-follow').click();assert.equal(await page.locator('#feed .post-follow').getAttribute('aria-pressed'),'false');assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('post-follow')),true);
  mode='anonymous';await page.reload();await page.waitForSelector('#feed .observer-anonymous');assert.equal(await page.locator('#feed .post-follow').count(),0);assert.equal(await page.locator('#feed .observer-link').count(),0);await page.locator('#feed .public-photo').click();assert.equal(await page.locator('#public-viewer-follow').count(),0);assert.equal(await page.locator('#public-viewer .viewer-observer .observer-link').count(),0);await page.keyboard.press('Escape');mode='posts';await page.reload();await page.waitForSelector('#feed .post-follow');
  channelGallery=true;await page.locator('#feed .observer-link').click();await page.waitForFunction(()=>document.querySelectorAll('.channel-entry').length===2);assert.match(new URL(page.url()).hash,/#channel\/nature-test/);
  await page.locator('#channel-follow').click();assert.equal(await page.locator('#channel-follow').getAttribute('aria-pressed'),'true');
  await page.locator('[data-channel-group="flowering"]').click();assert.equal(await page.locator('.channel-entry').count(),1);assert.equal(await page.locator('.channel-entry h3').textContent(),'꽃의 기록');assert.equal(await page.locator('.channel-entry-top>span:last-child').textContent(),'02');
  await page.locator('#lang').selectOption('ja',{force:true});assert.equal(await page.locator('[data-channel-group="flowering"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.channel-entry').count(),1);
  await page.locator('[data-channel-group="ferns"]').click();channelFail=true;await page.locator('#channel-more').click();await page.waitForFunction(()=>document.querySelector('#channel-more').textContent==='再試行');assert.equal(await page.locator('.channel-entry').count(),1);
  await page.locator('#lang').selectOption('ko',{force:true});assert.match(await page.locator('#channel-state').textContent(),/불러오지/);assert.equal(await page.locator('#channel-more').textContent(),'다시 시도');
  channelFail=false;await page.locator('#channel-more').click();await page.waitForFunction(()=>document.querySelectorAll('.channel-entry').length===2);assert.equal(await page.locator('#channel-more').isVisible(),false);assert.equal(await page.locator('[data-channel-group="ferns"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('[data-channel-group="ferns"] small').textContent(),'02');
  const tabsBeforeChannelComments=context.pages().length;await page.locator('[data-public-comments="8"]').click();await page.waitForFunction(()=>document.querySelectorAll('#public-viewer .comment').length===2);assert.equal(await page.locator('#public-viewer-title').textContent(),'지난 숲의 기록');assert.equal(await page.locator('#public-viewer .comments').evaluate(e=>e.open),true);assert.equal(await page.evaluate(()=>document.activeElement.id),'public-comments-toggle');assert.equal(await page.locator('#public-viewer .comment-compose').evaluate(e=>e.getBoundingClientRect().bottom<=document.querySelector('#public-viewer .viewer-page-nav').getBoundingClientRect().top+1),true,'loaded discussion is visible above the photo controls');assert.equal(context.pages().length,tabsBeforeChannelComments);assert.equal(new URL(page.url()).hash,'#channel/nature-test');
  await page.locator('#public-viewer .comment-list').focus();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#public-viewer-title').textContent(),'지난 숲의 기록','arrows in the discussion do not turn the photo');await page.locator('#public-viewer-next').click();assert.equal(await page.locator('#public-viewer-title').textContent(),'새 고사리 기록');assert.equal(await page.locator('#public-viewer .comments').getAttribute('data-id'),'10');assert.equal(await page.locator('#public-viewer .comment').count(),0,'next photo does not inherit another record discussion');
  await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.dataset.publicComments==='10');let releaseComments;commentGate=new Promise(resolve=>releaseComments=resolve);await page.locator('[data-public-comments="10"]').click();await page.waitForFunction(()=>document.querySelector('#public-viewer .comment-list').getAttribute('aria-busy')==='true');await page.locator('#public-viewer .record-viewer-layout').evaluate(e=>{e.dispatchEvent(new WheelEvent('wheel',{bubbles:true,deltaY:-400}));e.scrollTop=0});releaseComments();commentGate=null;await page.waitForFunction(()=>document.querySelectorAll('#public-viewer .comment').length===2);assert.equal(await page.locator('#public-viewer .record-viewer-layout').evaluate(e=>e.scrollTop),0,'manual scrolling cancels pending discussion reveal');await page.locator('#public-comments-toggle').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,'channel-discussion-mobile.png')});await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.dataset.publicComments==='10');
  const cachedChannelReads=commentPages.length;await page.locator('[data-public-comments="10"]').click();assert.equal(await page.locator('#public-viewer .comment').count(),2);assert.equal(commentPages.length,cachedChannelReads);await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.dataset.publicComments==='10');await page.locator('[data-public-comments="10"]').screenshot({path:path.join(output,'channel-comment-button.png')});
  await page.locator('.channel-entry .public-photo').last().click();assert.equal(await page.locator('#public-viewer-title').textContent(),'새 고사리 기록');assert.equal(await page.locator('#public-viewer .viewer-page-nav [role="status"]').textContent(),'2 / 2');assert.equal(await page.locator('#public-viewer-next').isDisabled(),true);
  await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#public-viewer-title').textContent(),'지난 숲의 기록');assert.equal(await page.locator('#public-viewer-prev').isDisabled(),true);await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#public-viewer-title').textContent(),'지난 숲의 기록');
  await page.locator('#public-viewer-next').click();assert.equal(await page.locator('#public-viewer-title').textContent(),'새 고사리 기록');await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.dataset.publicPhoto==='10');
  await page.locator('[data-channel-group="all"]').click();assert.equal(await page.locator('.channel-entry').count(),4);
  const readsBeforeChannelLayout=requests;await page.locator('#channel-grid-view').click();assert.equal(await page.locator('#public-grid-view').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.journal-toolbar').isVisible(),false);assert.equal(await page.locator('.channel-cover h1').textContent(),'nature-test');assert.match(await page.title(),/nature-test/);
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:844});
    for(const locale of locales){
      await page.locator('#lang').selectOption(locale,{force:true});assert.equal(await page.locator('.channel-grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),width>900?3:2);assert.equal(await page.locator('.channel-entry .public-photo img').first().evaluate(e=>getComputedStyle(e).objectFit),'contain');assert.equal(await page.locator('.channel-entry-notes>p').first().isVisible(),false);assert.equal(await page.locator('.channel-comments').first().isVisible(),true);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'channel gallery overflow '+width+' '+locale);
    }
    await page.locator('#lang').selectOption('ko',{force:true});await page.evaluate(()=>scrollTo(0,0));await page.locator('.channel-entry .public-photo img').first().evaluate(e=>e.decode());assert.ok(await page.locator('.channel-entry .public-photo').first().evaluate(e=>e.getBoundingClientRect().top<620));await page.screenshot({path:path.join(output,'channel-gallery-'+width+'.png')});
  }
  await page.setViewportSize({width:390,height:844});await page.locator('#channel-head [data-public-comments="8"]').click();assert.equal(await page.locator('#public-viewer .comments').evaluate(e=>e.open),true);assert.equal(await page.locator('#public-viewer .comment').count(),2);await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.dataset.publicComments==='8');
  await page.locator('[data-channel-group="ferns"]').click();await page.locator('#channel-list-view').click();assert.equal(await page.locator('[data-channel-group="ferns"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.channel-entry').count(),2);assert.equal(await page.locator('.channel-grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),1);assert.equal(await page.locator('.channel-entry-notes>p').first().isVisible(),true);assert.equal(await page.locator('#public-list-view').getAttribute('aria-pressed'),'true');assert.equal(await page.evaluate(()=>localStorage.getItem('nature-photo-layout-v1')),'list');assert.equal(requests,readsBeforeChannelLayout);await page.locator('[data-channel-group="all"]').click();
  await page.locator('.channel-entry .public-photo').first().click();
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:800});
    for(const locale of locales){await page.locator('#lang').selectOption(locale,{force:true});const layout=await page.locator('#public-viewer').evaluate(e=>{const body=e.querySelector('.record-viewer-layout'),next=e.querySelector('#public-viewer-next').getBoundingClientRect(),author=e.querySelector('.viewer-observer').getBoundingClientRect(),bar=e.querySelector('.record-viewer-bar').getBoundingClientRect(),comments=e.querySelector('#public-viewer-comments').getBoundingClientRect();return {overflow:e.scrollWidth>e.clientWidth+1||body.scrollWidth>body.clientWidth+1,visible:next.bottom<=innerHeight&&next.top>=0,author:author.top>=bar.top&&author.bottom<=bar.bottom,comments:comments.top>=0&&comments.bottom<=innerHeight}});assert.equal(layout.overflow,false,'public viewer overflow '+width+' '+locale);assert.equal(layout.visible,true,'public navigation visible '+width+' '+locale);assert.equal(layout.author,true,'author remains in the header '+width+' '+locale);assert.equal(layout.comments,true,'discussion shortcut stays visible '+width+' '+locale)}
    await page.locator('#lang').selectOption('ko',{force:true});await page.screenshot({path:path.join(output,'public-viewer-'+width+'.png')});
  }
  await page.setViewportSize({width:390,height:844});
  const shortcutReads=commentPages.length;await page.locator('#public-viewer-comments').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'public-comments-toggle');assert.equal(await page.locator('#public-viewer .comments').evaluate(e=>e.open),true);assert.equal(commentPages.length,shortcutReads);const fixedAuthor=await page.locator('#public-viewer .viewer-observer').boundingBox();assert.ok(fixedAuthor.y>=0&&fixedAuthor.y+fixedAuthor.height<180,'author stays reachable while reading comments');await page.locator('#public-comments-toggle').click();await page.locator('#public-viewer .record-viewer-layout').evaluate(e=>e.scrollTop=0);
  await page.locator('#public-viewer').focus();const publicTouch=await context.newCDPSession(page);await publicTouch.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  async function swipePublic(dx,dy=0,two=false){
    await page.locator('#public-viewer .record-viewer-layout').evaluate(e=>e.scrollTop=0);
    const box=await page.locator('#public-viewer .record-viewer-image').boundingBox(),x=box.x+box.width/2,y=box.y+Math.min(box.height/2,140),points=t=>[{x:x+dx*t,y:y+dy*t,id:1},...(two?[{x:x+dx*t+20,y:y+dy*t+20,id:2}]:[])];
    await publicTouch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(0)});for(const t of [.2,.4,.6,.8,1])await publicTouch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(t)});await publicTouch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(120);
  }
  await swipePublic(-110);assert.equal(await page.locator('#public-viewer-title').textContent(),'꽃의 기록');
  await swipePublic(110);assert.equal(await page.locator('#public-viewer-title').textContent(),'지난 숲의 기록');
  await swipePublic(10,-110);assert.equal(await page.locator('#public-viewer-title').textContent(),'지난 숲의 기록');
  await swipePublic(-100,0,true);assert.equal(await page.locator('#public-viewer-title').textContent(),'지난 숲의 기록');
  await page.locator('#lang').selectOption('ar',{force:true});await swipePublic(110);assert.equal(await page.locator('#public-viewer-title').textContent(),'꽃의 기록');await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#public-viewer-title').textContent(),'새 고사리 기록');await page.locator('#lang').selectOption('ko',{force:true});
  await publicTouch.send('Emulation.setTouchEmulationEnabled',{enabled:false});await publicTouch.detach();
  await page.locator('#public-viewer-next').click();assert.equal(await page.locator('#public-viewer-title').textContent(),'곤충 기록');assert.equal(await page.locator('#public-viewer-next').isDisabled(),true);await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.dataset.publicPhoto==='11');

  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:844});
    for(const locale of locales){await page.locator('#lang').selectOption(locale,{force:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'channel overflow '+width+' '+locale)}
    await page.locator('#lang').selectOption('ko',{force:true});await page.evaluate(()=>scrollTo(0,0));
    if(width<=390)assert.ok(await page.locator('.channel-entry .public-photo').first().evaluate(e=>e.getBoundingClientRect().top)<610,'channel photo visible near top');
    await page.screenshot({path:path.join(output,'channel-'+width+'.png')});
  }
  await page.setViewportSize({width:390,height:844});await page.locator('[data-channel-group="insects"]').click();await page.screenshot({path:path.join(output,'channel-mobile.png')});channelGallery=false;

  await page.locator('#channel-back').click();assert.equal(new URL(page.url()).hash,'#observations');await page.reload();await page.waitForSelector('.card');assert.equal(await page.locator('#journal-discover').getAttribute('aria-selected'),'true');
  await page.locator('#journal-following').click();await page.reload();await page.waitForSelector('.card');assert.equal(await page.locator('#journal-following').getAttribute('aria-selected'),'true');assert.equal(await page.locator('#feed .post-heading h2').textContent(),'지난 숲의 기록');await page.waitForFunction(()=>document.querySelector('.subscription-photo img')?.dataset.coverPost==='7');assert.equal(await page.locator('.subscription-latest').textContent(),'고사리 관찰');assert.equal(await page.locator('.subscription-classification>span').textContent(),'양치식물');await page.locator('.subscription-photo img').evaluate(e=>e.decode());
  await page.locator('.channel-chip').focus();
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:900});
    for(const locale of locales){await page.locator('#lang').selectOption(locale,{force:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'subscription cover overflow '+width+' '+locale);assert.equal(await page.locator('.subscription-photo img').evaluate(e=>getComputedStyle(e).objectFit),'contain');assert.equal(await page.evaluate(()=>document.activeElement.dataset.observerCover),'nature-test');assert.equal(await page.locator('.subscription-classification>span').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true)}
    await page.locator('#lang').selectOption('ko',{force:true});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(output,'subscription-cover-'+width+'.png')});
  }
  await page.locator('.subscription-photo img').evaluate(e=>e.src='data:image/jpeg;base64,invalid');await page.waitForFunction(()=>document.querySelector('.subscription-photo img').hidden);assert.equal(await page.locator('.subscription-photo>.ui-icon').isVisible(),true);await page.locator('#lang').selectOption('ja',{force:true});await page.locator('#lang').selectOption('ko',{force:true});await page.locator('.subscription-photo img').evaluate(e=>e.decode());assert.equal(await page.locator('.subscription-photo img').isVisible(),true);await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:path.join(output,'following-mobile.png')});followTitle='수정한 숲의 기록';await page.reload();await page.waitForSelector('#feed .public-photo');await page.locator('#feed .public-photo').click();assert.equal(await page.locator('#public-viewer-title').textContent(),'수정한 숲의 기록');assert.equal(await page.locator('#public-viewer-next').isDisabled(),true);await page.keyboard.press('Escape');followTitle='지난 숲의 기록';
  await page.locator('#feed .public-photo').click();await page.locator('#public-viewer-follow').click();assert.equal(await page.locator('#public-viewer').evaluate(e=>e.open),true);await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.id==='journal-following');await page.waitForSelector('#find-observers');assert.equal(await page.locator('#feed .card').count(),0);assert.equal(await page.evaluate(()=>document.activeElement.id),'journal-following');await page.locator('#journal-discover').click();await page.locator('#feed .post-follow').click();assert.equal(await page.locator('#feed .post-follow').getAttribute('aria-pressed'),'true');await page.locator('#journal-following').click();await page.waitForSelector('#feed .card');
  await page.goBack();assert.equal(new URL(page.url()).hash,'#observations');await page.goForward();assert.equal(new URL(page.url()).hash,'#following');
  await page.locator('#journal-discover').click();

  await page.locator('.mobile-upload').click();assert.equal(await page.locator('#dialog').evaluate(e=>e.open),true);
  await page.locator('.form-submit').click();assert.equal(await page.locator('#dialog').evaluate(e=>e.open),true);
  assert.equal(await page.locator('.upload-identity').evaluate(e=>e.open),true);assert.equal(await page.locator('#upload-anonymous').getAttribute('role'),'switch');
  await page.locator('#upload-nickname').fill('숲의 기록자');assert.equal(await page.locator('#upload-identity-name').textContent(),'숲의 기록자');await page.locator('#upload-anonymous').check();assert.equal(await page.locator('#upload-identity-name').textContent(),'익명 관찰자');assert.equal(await page.locator('#upload-nickname').inputValue(),'숲의 기록자');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('nature-profile-v1'))?.nickname||''),'');await page.screenshot({path:path.join(output,'upload-observer-anonymous.png')});
  await page.locator('#close').click();await page.locator('.mobile-upload').click();assert.equal(await page.locator('#upload-nickname').inputValue(),'');assert.equal(await page.locator('#upload-anonymous').isChecked(),false);await page.locator('#upload-nickname').fill('숲의 기록자');

  await page.locator('#record-photo').setInputFiles(path.join(root,'assets/species/82574.jpg'));
  await page.locator('#title').fill('청나래고사리');await page.locator('#record-group-summary').click();await page.locator('[data-record-group="ferns"]').click();await page.locator('#description').fill('직접 촬영한 생물 사진');await page.locator('#record-date').fill('2026-12-16');await page.locator('#record-location').fill('숲길의 작은 계곡 옆, 나무 그늘 아래에서 관찰');
  await page.waitForSelector('#record-preview:not([hidden])');
  assert.equal(await page.locator('#record-kingdom-Plants').locator('..').locator('[data-record-group]').count(),4);assert.equal(await page.locator('#record-kingdom-Animals').locator('..').locator('[data-record-group]').count(),8);assert.equal(await page.locator('#record-kingdom-Fungi').locator('..').locator('[data-record-group]').count(),1);
  const editorGroups=await page.locator('[data-record-group]').evaluateAll(es=>es.map(e=>e.dataset.recordGroup));
  for(const group of editorGroups){await page.locator('#record-group-summary').click();await page.locator('[data-record-group="'+group+'"]').click();assert.equal(await page.locator('#category').inputValue(),group);assert.equal(await page.locator('.record-group-picker').evaluate(e=>e.open),false);assert.equal(await page.locator('[data-record-group][aria-pressed="true"]').count(),1);assert.equal(await page.evaluate(()=>document.activeElement.id),'record-group-summary')}
  await page.locator('#record-group-summary').click();await page.locator('[data-record-group="ferns"]').click();

  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:800});await page.locator('#record-group-summary').click();
    for(const locale of locales){
      await page.locator('#lang').selectOption(locale,{force:true});
      assert.equal(await page.locator('#record-group-name').textContent(),await page.locator('#category option:checked').textContent());
      const editor=await page.locator('#dialog').evaluate(dialog=>{const body=dialog.querySelector('.record-editor-body'),save=dialog.querySelector('.form-submit').getBoundingClientRect(),r=dialog.getBoundingClientRect();return {overflow:dialog.scrollWidth>dialog.clientWidth+1,bodyOverflow:body.scrollWidth>body.clientWidth+1,saveVisible:save.bottom<=innerHeight&&save.top>=r.top,fit:getComputedStyle(dialog.querySelector('#record-preview')).objectFit}});
      assert.equal(editor.overflow,false,'editor overflow '+width+' '+locale);assert.equal(editor.bodyOverflow,false,'editor body overflow '+width+' '+locale);assert.equal(editor.saveVisible,true,'save visible '+width+' '+locale);assert.equal(editor.fit,'contain');
      await page.locator('.record-editor-body').evaluate(e=>e.scrollTop=e.scrollHeight);
      assert.ok(await page.locator('.form-submit').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
    }
    await page.locator('#lang').selectOption('ko',{force:true});await page.locator('#record-group-summary').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,'category-picker-'+width+'.png')});await page.locator('#record-group-summary').click();await page.locator('.record-editor-body').evaluate(e=>e.scrollTop=0);
    await page.screenshot({path:path.join(output,'upload-'+width+'.png')});
  }
  await page.locator('#record-group-summary').click();await page.locator('[data-record-group="mammals"]').focus();await page.keyboard.press('Escape');assert.equal(await page.locator('#dialog').evaluate(e=>e.open),true);assert.equal(await page.locator('.record-group-picker').evaluate(e=>e.open),false);assert.equal(await page.locator('#category').inputValue(),'ferns');assert.equal(await page.evaluate(()=>document.activeElement.id),'record-group-summary');
  await page.setViewportSize({width:390,height:900});
  await page.locator('#upload-nickname').fill('');await page.locator('#upload-identity-summary').click();await page.locator('.form-submit').click();assert.equal(await page.locator('#dialog').evaluate(e=>e.open),true);assert.equal(await page.locator('.upload-identity').evaluate(e=>e.open),true);assert.equal(await page.locator('#upload-nickname').getAttribute('aria-invalid'),'true');assert.equal(await page.evaluate(()=>document.activeElement.id),'upload-nickname');
  await page.locator('#upload-nickname').fill('숲의 기록자');assert.equal(await page.locator('#record-error').textContent(),'');await page.keyboard.press('Escape');assert.equal(await page.locator('#dialog').evaluate(e=>e.open),true);assert.equal(await page.locator('.upload-identity').evaluate(e=>e.open),false);assert.equal(await page.evaluate(()=>document.activeElement.id),'upload-identity-summary');await page.locator('.record-editor-body').evaluate(e=>e.scrollTop=0);await page.screenshot({path:path.join(output,'upload-observer-collapsed.png')});
  await page.screenshot({path:path.join(output,'upload-mobile.png')});
  await page.locator('.form-submit').click();await page.waitForSelector('.book-page .mounted-photo');assert.equal(await page.locator('#journal-status').getAttribute('data-kind'),'success');assert.equal(await page.locator('#journal-status').evaluate(e=>getComputedStyle(e).position),'fixed');await page.locator('#lang').selectOption('ja',{force:true});assert.equal(await page.locator('#journal-status').textContent(),'図鑑に記録しました。');await page.locator('#lang').selectOption('ko',{force:true});await page.waitForFunction(()=>document.querySelector('#journal-status').textContent==='',{},{timeout:8000});await page.reload();await page.waitForSelector('.book-page .mounted-photo');assert.match(await page.locator('.book-index h2').textContent(),/숲의 기록자/);assert.equal(await page.locator('.book-page time').getAttribute('datetime'),'2026-12-16');assert.deepEqual(await page.locator('.book-page dt').allTextContents(),['관찰 날짜','관찰 장소']);await page.locator('.book-page').first().screenshot({path:path.join(output,'specimen-label-mobile.png')});await page.locator('[data-record-photo]').click();await page.waitForSelector('#record-viewer[open]');assert.equal(await page.locator('#record-viewer-title').textContent(),'청나래고사리');assert.equal(await page.locator('#record-viewer .observation-facts dd').last().textContent(),'숲길의 작은 계곡 옆, 나무 그늘 아래에서 관찰');await page.screenshot({path:path.join(output,'record-viewer-mobile.png')});await page.keyboard.press('Escape');await page.locator('[data-publish]').click();const draft=new URL(await page.locator('#publish-dialog a').getAttribute('href'));assert.equal(draft.hostname,'github.com');assert.equal(draft.pathname,'/DOHOON819/nature-photo-community/issues/new');assert.match(draft.searchParams.get('body'),/nature-group:ferns/);assert.equal(draft.searchParams.get('title'),'청나래고사리');
  assert.equal(await page.locator('.publish-specimen .handwritten-note').textContent(),'직접 촬영한 생물 사진');assert.equal(await page.locator('.publish-specimen time').getAttribute('datetime'),'2026-12-16');assert.equal(await page.locator('.publish-specimen .observation-facts dd').last().textContent(),'숲길의 작은 계곡 옆, 나무 그늘 아래에서 관찰');
  const authorDraft=async()=>{const href=new URL(await page.locator('#publish-continue').getAttribute('href'));return JSON.parse(decodeURIComponent(href.searchParams.get('body').match(/<!-- nature-author:([^\s]+) -->/)[1]))};
  await page.locator('#publish-profile').click();await page.locator('#profile-nickname').fill('밤숲 관찰자');await page.locator('#profile-save').click();assert.equal(await page.locator('#publish-dialog').evaluate(e=>e.open),true);assert.equal(await page.locator('.publish-identity-name strong').textContent(),'밤숲 관찰자');assert.equal((await authorDraft()).nickname,'밤숲 관찰자');assert.equal(await page.evaluate(()=>document.activeElement.id),'publish-profile');
  await page.locator('#publish-profile').click();await page.locator('#profile-anonymous').check();await page.locator('#profile-save').click();assert.equal(await page.locator('.publish-identity-name strong').textContent(),'익명 관찰자');assert.equal((await authorDraft()).anonymous,true);assert.equal((await authorDraft()).nickname,'');
  await page.locator('#publish-profile').click();await page.locator('#profile-nickname').fill('숲의 기록자');await page.locator('#profile-anonymous').uncheck();await page.locator('#profile-save').click();assert.equal((await authorDraft()).nickname,'숲의 기록자');
  const downloadEvent=page.waitForEvent('download');await page.locator('#publish-download').click();const photoDownload=await downloadEvent;assert.match(photoDownload.suggestedFilename(),/\.jpg$/);assert.equal(fs.readFileSync(await photoDownload.path()).subarray(0,3).toString('hex'),'ffd8ff');
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:800});
    for(const locale of locales){
      await page.locator('#lang').selectOption(locale,{force:true});
      const layout=await page.locator('#publish-dialog').evaluate(e=>{const r=e.getBoundingClientRect(),action=e.querySelector('#publish-continue').getBoundingClientRect(),body=e.querySelector('.publish-content');return {overflow:e.scrollWidth>e.clientWidth+1||body.scrollWidth>body.clientWidth+1,visible:action.bottom<=innerHeight&&action.top>=r.top,fit:getComputedStyle(e.querySelector('.publish-photo-mount img')).objectFit}});
      assert.equal(layout.overflow,false,'publication overflow '+width+' '+locale);assert.equal(layout.visible,true,'publication action visible '+width+' '+locale);assert.equal(layout.fit,'contain');assert.equal(await page.locator('#publish-download').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight),true,'photo download visible '+width+' '+locale);
    }
    await page.locator('#lang').selectOption('ko',{force:true});await page.locator('.publish-content').evaluate(e=>e.scrollTop=0);await page.screenshot({path:path.join(output,'publish-'+width+'.png')});
  }
  await page.setViewportSize({width:390,height:844});

  await page.keyboard.press('Escape');
  await page.locator('.mobile-upload').click();assert.equal(await page.locator('.upload-identity').evaluate(e=>e.open),false);assert.equal(await page.locator('#upload-identity-name').textContent(),'숲의 기록자');await page.locator('#record-photo').setInputFiles(path.join(root,'assets/species/52764.jpg'));await page.locator('#title').fill('두메꿀풀');await page.locator('#record-group-summary').click();await page.locator('[data-record-group="flowering"]').click();await page.locator('#description').fill('Prunella VULGARIS\n'+('잎과 꽃의 모습을 관찰했습니다.\n').repeat(12));await page.locator('.form-submit').click();await page.waitForSelector('.book-page .mounted-photo');
  await page.waitForFunction(()=>!document.querySelector('#dialog').open&&document.querySelector('.book-page h2')?.textContent==='두메꿀풀');assert.equal(await page.locator('.book-page h2').textContent(),'두메꿀풀');await page.locator('[data-record-photo]').click();await page.locator('#record-viewer-next').click();assert.equal(await page.locator('#record-viewer-title').textContent(),'청나래고사리');await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#record-viewer-title').textContent(),'두메꿀풀');await page.keyboard.press('Escape');
  await page.locator('.observation-label').scrollIntoViewIfNeeded();
  const readerBar=await page.locator('.book-pagination').evaluate(e=>{const r=e.getBoundingClientRect(),app=document.querySelector('.mobile-nav').getBoundingClientRect();return{visible:r.top>=0&&r.bottom<=app.top,sticky:getComputedStyle(e).position}});assert.equal(readerBar.visible,true);assert.equal(readerBar.sticky,'sticky');
  await page.screenshot({path:path.join(output,'reading-bar-mobile.png')});
  await page.locator('#book-next').click();assert.equal(await page.locator('.book-page h2').textContent(),'청나래고사리');assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('book-pagination')),true);assert.equal(await page.locator('#book-next').isDisabled(),true);
  const newPageTop=await page.locator('.book-spread').evaluate(e=>e.getBoundingClientRect().top-Math.max(document.querySelector('.header').getBoundingClientRect().bottom,document.querySelector('.journal-tabs').getBoundingClientRect().bottom));assert.ok(newPageTop>=10&&newPageTop<30,'new page starts below the app header and journal tabs');
  await page.locator('#book-prev').click();assert.equal(await page.locator('.book-page h2').textContent(),'두메꿀풀');
  async function chooseBookRecord(index){await page.locator('#record-jump').click();await page.locator('[data-record-choice="'+index+'"]').click();await page.waitForFunction(()=>!document.querySelector('#book-index-dialog').open&&document.querySelector('#record-jump').getAttribute('aria-expanded')==='false');assert.equal(await page.evaluate(()=>document.activeElement.id),'record-jump')}
  assert.equal(await page.locator('[data-book-index]').count(),2);await page.locator('[data-book-index="1"]').click();assert.equal(await page.locator('.book-page h2').textContent(),'청나래고사리');await chooseBookRecord(0);assert.equal(await page.locator('.book-page h2').textContent(),'두메꿀풀');
  assert.equal(await page.locator('.book-spread').evaluate(e=>e.getAnimations({subtree:true}).length),0,'reduced motion turns pages without animation');
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const locale of ['ko','ar']){
    await page.locator('#lang').selectOption(locale,{force:true});
    for(const direction of ['next','prev']){
      const motion=await page.evaluate(direction=>{
        document.querySelector('#book-'+direction).click();
        const spread=document.querySelector('.book-spread'),animations=spread.getAnimations({subtree:true});
        for(const animation of animations){animation.pause();animation.currentTime=60}
        return{count:animations.length,shift:new DOMMatrixReadOnly(getComputedStyle(spread).transform).m41,title:spread.querySelector('h2').textContent,opacity:getComputedStyle(spread.querySelector('.book-page')).opacity};
      },direction);
      assert.equal(motion.count,2);assert.equal(motion.opacity,'1','photographs stay opaque while turning');assert.equal(motion.title,direction==='next'?'청나래고사리':'두메꿀풀');assert.equal(Math.sign(motion.shift),(direction==='next'?1:-1)*(locale==='ar'?-1:1),'paper follows the reading direction');
      if(locale==='ko'&&direction==='next')await page.screenshot({path:path.join(output,'book-page-turn.png')});
      await page.locator('.book-spread').evaluate(async e=>{const animations=e.getAnimations({subtree:true});for(const animation of animations)animation.play();await Promise.all(animations.map(a=>a.finished))});
      assert.equal(await page.locator('.book-spread').evaluate(e=>getComputedStyle(e).transform),'none');
    }
  }
  await page.locator('#lang').selectOption('ko',{force:true});await page.emulateMedia({reducedMotion:'reduce'});
  const touchSession=await context.newCDPSession(page);await touchSession.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  async function swipeSurface(selector,dx,dy=0,twoFingers=false){
    await page.locator(selector).scrollIntoViewIfNeeded();const r=await page.locator(selector).boundingBox(),x=r.x+r.width/2-dx/2,y=Math.max(90,Math.min(r.y+r.height/2,600));
    const points=(step)=>[{id:1,x:x+dx*step,y:y+dy*step},...(twoFingers?[{id:2,x:x+dx*step+20,y:y+dy*step+25}]:[])];
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(0)});
    for(const step of [.2,.4,.6,.8,1])await touchSession.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(step)});
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(120);
  }
  await swipeSurface('.mounted-photo',-140);assert.equal(await page.locator('.book-page h2').textContent(),'청나래고사리');assert.equal(await page.locator('#record-viewer').evaluate(e=>e.open),false,'swipe must not also open the photo');
  await swipeSurface('.mounted-photo',-140);assert.equal(await page.locator('.book-page h2').textContent(),'청나래고사리','stop at last page');assert.equal(await page.locator('#record-viewer').evaluate(e=>e.open),false);
  await swipeSurface('.mounted-photo',140);assert.equal(await page.locator('.book-page h2').textContent(),'두메꿀풀');
  await swipeSurface('.mounted-photo',12,-110);assert.equal(await page.locator('.book-page h2').textContent(),'두메꿀풀','vertical scroll stays on the page');
  await swipeSurface('.mounted-photo',-100,0,true);assert.equal(await page.locator('.book-page h2').textContent(),'두메꿀풀','two fingers do not turn a page');
  await page.locator('[data-record-photo]').click();await swipeSurface('#record-viewer .record-viewer-image',-140);assert.equal(await page.locator('#record-viewer-title').textContent(),'청나래고사리');await swipeSurface('#record-viewer .record-viewer-image',140);assert.equal(await page.locator('#record-viewer-title').textContent(),'두메꿀풀');assert.equal(await page.locator('#record-viewer-next').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight),true);
  await page.screenshot({path:path.join(output,'swipe-viewer-mobile.png')});await page.keyboard.press('Escape');
  await page.locator('#lang').selectOption('ar',{force:true});await swipeSurface('.mounted-photo',140);assert.equal(await page.locator('.book-page h2').textContent(),'청나래고사리','RTL next page uses a right swipe');await swipeSurface('.mounted-photo',-140);assert.equal(await page.locator('.book-page h2').textContent(),'두메꿀풀');await page.locator('#lang').selectOption('ko',{force:true});
  await touchSession.send('Emulation.setTouchEmulationEnabled',{enabled:false});await touchSession.detach();
  await page.screenshot({path:path.join(output,'notebook-mobile.png')});
  await page.locator('#record-index').screenshot({path:path.join(output,'record-index.png')});
  await chooseBookRecord(1);await page.locator('[data-edit]').click();await page.locator('#description').fill('수정한 고사리 관찰 기록');await page.locator('.form-submit').click();await page.waitForFunction(()=>!document.querySelector('#dialog').open&&document.querySelector('.handwritten-note')?.textContent==='수정한 고사리 관찰 기록');assert.equal(await page.locator('#record-jump').getAttribute('value'),'1');
  await page.locator('[data-filter="ferns"]').click();await page.locator('.mobile-upload').click();await page.locator('#record-photo').setInputFiles(path.join(root,'assets/species/52764.jpg'));await page.locator('#title').fill('새로운 꿀풀 관찰');await page.locator('#record-group-summary').click();await page.locator('[data-record-group="flowering"]').click();await page.locator('.form-submit').click();await page.waitForFunction(()=>!document.querySelector('#dialog').open&&document.querySelector('.book-page h2')?.textContent==='새로운 꿀풀 관찰');assert.equal(await page.locator('[data-filter="all"]').getAttribute('aria-pressed'),'true');

  await page.locator('#book-query').fill('꿀풀');assert.equal(await page.locator('#book-match-count').textContent(),'2 / 3');assert.equal(await page.locator('[data-book-index]').count(),2);await page.locator('[data-record-photo]').click();await page.locator('#record-viewer-next').click();assert.equal(await page.locator('#record-viewer-title').textContent(),'두메꿀풀');assert.equal(await page.locator('#record-viewer-next').isDisabled(),true);await page.keyboard.press('Escape');
  await page.locator('#journal-discover').click();assert.equal(await page.locator('#journal-search').isVisible(),false);await page.locator('#journal-mine').click();assert.equal(await page.locator('#book-query').inputValue(),'꿀풀');assert.equal(await page.locator('#book-match-count').textContent(),'2 / 3');
  await page.locator('#record-jump').click();assert.equal(await page.locator('[data-record-choice]').count(),2);assert.deepEqual(await page.locator('.book-index-choice>strong').allTextContents(),['새로운 꿀풀 관찰','두메꿀풀']);await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#book-index-dialog').open&&document.querySelector('#record-jump').getAttribute('aria-expanded')==='false');assert.equal(await page.locator('#record-jump').getAttribute('aria-expanded'),'false');assert.equal(await page.evaluate(()=>document.activeElement.id),'record-jump');
  await page.locator('#book-query').fill('ｐｒｕｎｅｌｌａ');assert.equal(await page.locator('.book-page h2').textContent(),'두메꿀풀');assert.equal(await page.locator('#book-match-count').textContent(),'1 / 3');
  await page.locator('#book-query').fill('계곡');assert.equal(await page.locator('.book-page h2').textContent(),'청나래고사리');await page.locator('[data-filter="flowering"]').click();assert.equal(await page.locator('.no-matching-page h2').textContent(),'검색 결과가 없습니다.');assert.equal(await page.locator('#book-match-count').textContent(),'0 / 3');assert.equal(await page.locator('[data-filter="ferns"]>span:last-child').textContent(),'1');await page.locator('#book-reset-search').click();assert.equal(await page.locator('#book-query').inputValue(),'');assert.equal(await page.locator('#book-match-count').textContent(),'3 / 3');
  await page.locator('#book-query').focus();
  await page.locator('#book-query').evaluate(e=>{window.searchInputReference=e;e.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));e.value='고';e.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,data:'고'}))});assert.equal(await page.locator('#book-match-count').textContent(),'3 / 3');
  await page.locator('#book-query').evaluate(e=>{e.value='고사리';e.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'고사리'}));e.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:false}))});assert.equal(await page.locator('#book-match-count').textContent(),'1 / 3');assert.equal(await page.evaluate(()=>window.searchInputReference===document.activeElement&&window.searchInputReference.isConnected),true);assert.equal(await page.locator('.book-page h2').textContent(),'청나래고사리');
  await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(output,'notebook-search-mobile.png')});
  await page.locator('[data-edit]').click();await page.locator('.form-submit').click();await page.waitForFunction(()=>!document.querySelector('#dialog').open);assert.equal(await page.locator('#book-query').inputValue(),'');assert.equal(await page.locator('#book-match-count').textContent(),'3 / 3');assert.equal(await page.locator('.book-page h2').textContent(),'청나래고사리');
  await chooseBookRecord(1);assert.equal(await page.locator('.book-page h2').textContent(),'두메꿀풀');await page.setViewportSize({width:1440,height:900});assert.equal(await page.locator('#record-jump').getAttribute('value'),'1');await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>document.querySelectorAll('.book-page h2').length===1);assert.equal(await page.locator('.book-page h2').textContent(),'두메꿀풀');
  await chooseBookRecord(2);assert.equal(await page.locator('.book-page h2').textContent(),'청나래고사리');await page.setViewportSize({width:1440,height:900});assert.equal(await page.locator('.book-page h2').first().textContent(),'청나래고사리');await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>document.querySelectorAll('.book-page h2').length===1);assert.equal(await page.locator('.book-page h2').textContent(),'청나래고사리');await chooseBookRecord(0);
  await page.locator('#record-jump').click();assert.equal(await page.locator('#record-jump').getAttribute('aria-expanded'),'true');assert.equal(await page.locator('.book-index-choice[aria-current="true"]').getAttribute('data-record-choice'),'0');await page.locator('[data-record-choice="1"]').focus();
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:800});
    for(const locale of locales){
      await page.locator('#lang').selectOption(locale,{force:true});
      const indexLayout=await page.locator('#book-index-dialog').evaluate(e=>{const grid=e.querySelector('.book-index-grid'),close=e.querySelector('#book-index-close').getBoundingClientRect();return{overflow:e.scrollWidth>e.clientWidth+1||grid.scrollWidth>grid.clientWidth+1,close:close.top>=0&&close.bottom<=innerHeight,columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,focused:document.activeElement.id}});
      assert.equal(indexLayout.overflow,false,'photo index overflow '+width+' '+locale);assert.equal(indexLayout.close,true);assert.equal(indexLayout.columns,width<600?2:3);assert.equal(indexLayout.focused,'record-choice-1');
    }
    await page.locator('#lang').selectOption('ko',{force:true});await page.screenshot({path:path.join(output,'photo-index-'+width+'.png')});
  }
  await page.locator('#book-index-close').click();await page.waitForFunction(()=>!document.querySelector('#book-index-dialog').open&&document.querySelector('#record-jump').getAttribute('aria-expanded')==='false');assert.equal(await page.evaluate(()=>document.activeElement.id),'record-jump');
  await page.setViewportSize({width:320,height:900});
  for(const locale of locales){
    await page.locator('#lang').selectOption(locale,{force:true});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'populated localized journal overflow '+locale);
    await page.locator('[data-filter="ferns"]').click();assert.equal(await page.locator('.cover-section').textContent(),await page.locator('[data-filter="ferns"] .filter-label').textContent());assert.equal(await page.locator('.cover-engraving use').getAttribute('href'),'#i-fern');assert.equal(await page.evaluate(()=>document.activeElement.dataset.filter),'ferns');assert.equal(await page.locator('.personal-cover h2').textContent(),'숲의 기록자');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'localized section cover overflow '+locale);
    await page.locator('[data-filter="all"]').click();assert.equal(await page.locator('.cover-section').count(),0);assert.equal(await page.locator('.cover-engraving use').count(),0);assert.equal(await page.evaluate(()=>document.activeElement.dataset.filter),'all');
  }
  await page.locator('#lang').selectOption('ko',{force:true});
  const backupEvent=page.waitForEvent('download');await page.locator('#backup-journal').click();const backupDownload=await backupEvent,backupData=JSON.parse(fs.readFileSync(await backupDownload.path(),'utf8'));assert.equal(backupData.version,1);assert.equal(backupData.entries.length,3);assert.equal(backupData.profile.nickname,'숲의 기록자');assert.ok(backupData.entries.every(e=>e.photo.startsWith('data:image/jpeg;base64,')));
  await page.locator('.storage-disclosure summary').click();assert.equal(await page.locator('.storage-popover').isVisible(),true);assert.ok(await page.locator('.storage-popover').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}));await page.keyboard.press('Escape');assert.equal(await page.locator('.storage-popover').isVisible(),false);
  assert.equal(await page.locator('.personal-cover h2').textContent(),'숲의 기록자');assert.equal(await page.locator('.personal-cover p strong').textContent(),'3');
  assert.equal(await page.locator('.page-taxonomy use').first().getAttribute('href'),'#i-flower');
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:1000});await page.evaluate(()=>scrollTo(0,0));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'populated journal overflow '+width);
    if(width<=390){const photoTop=await page.locator('.mounted-photo').first().evaluate(e=>e.getBoundingClientRect().top);assert.ok(photoTop<700,'personal photo remains visible below the search index: '+photoTop)}
    await page.locator('.storage-disclosure summary').click();assert.ok(await page.locator('.storage-popover').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}));await page.keyboard.press('Escape');
    await page.screenshot({path:path.join(output,'personal-cover-'+width+'.png')});
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('#profile-open').click();await page.locator('#profile-nickname').fill('임시 이름');assert.equal(await page.locator('#identity-preview-name').textContent(),'임시 이름');assert.equal(await page.locator('#profile-nickname-count').textContent(),'5 / 30');assert.equal(await page.locator('#identity-preview-mode').textContent(),'닉네임');await page.keyboard.press('Escape');assert.equal(await page.locator('.personal-cover h2').textContent(),'숲의 기록자');
  await page.locator('#profile-open').click();assert.equal(await page.locator('#profile-nickname').inputValue(),'숲의 기록자');await page.locator('#profile-nickname').fill('');await page.locator('#profile-save').click();assert.equal(await page.locator('#profile-dialog').evaluate(e=>e.open),true);assert.equal(await page.locator('#profile-nickname').getAttribute('aria-invalid'),'true');
  await page.locator('#profile-nickname').fill('숲의 기록자');await page.locator('#profile-anonymous').check();assert.equal(await page.locator('#identity-preview-name').textContent(),'익명 관찰자');assert.equal(await page.locator('#identity-preview-mode').textContent(),'익명으로 표시');assert.equal(await page.locator('#profile-nickname').inputValue(),'숲의 기록자');await page.locator('#profile-save').click();await page.reload();await page.waitForSelector('.personal-cover');assert.equal(await page.locator('.personal-cover h2').textContent(),'익명 관찰자');
  await page.locator('#profile-open').click();assert.equal(await page.locator('#profile-anonymous').isChecked(),true);assert.equal(await page.locator('#profile-nickname').inputValue(),'숲의 기록자');
  assert.equal(await page.locator('#profile-anonymous').evaluate(e=>Math.round(e.getBoundingClientRect().height)),26);
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:800});
    for(const locale of locales){
      await page.locator('#lang').selectOption(locale,{force:true});
      const layout=await page.locator('#profile-dialog').evaluate(e=>{const r=e.getBoundingClientRect(),save=e.querySelector('#profile-save').getBoundingClientRect(),body=e.querySelector('.profile-content');return {overflow:e.scrollWidth>e.clientWidth+1||body.scrollWidth>body.clientWidth+1,visible:save.bottom<=innerHeight&&save.top>=r.top}});
      assert.equal(await page.locator('#identity-preview-mode').textContent(),await page.locator('.anonymous-setting [data-j=anonymous]').textContent());assert.equal(await page.locator('#profile-nickname-count').textContent(),await page.evaluate(locale=>new Intl.NumberFormat(locale).format(document.querySelector('#profile-nickname').value.length)+' / '+new Intl.NumberFormat(locale).format(30),locale));assert.equal(layout.overflow,false,'profile overflow '+width+' '+locale);assert.equal(layout.visible,true,'profile save visible '+width+' '+locale);
    }
    await page.locator('#lang').selectOption('ko',{force:true});await page.locator('.profile-content').evaluate(e=>e.scrollTop=0);await page.screenshot({path:path.join(output,'profile-'+width+'.png')});
  }
  await page.locator('#profile-anonymous').uncheck();assert.equal(await page.locator('#identity-preview-name').textContent(),'숲의 기록자');await page.locator('#profile-save').click();assert.equal(await page.locator('.personal-cover h2').textContent(),'숲의 기록자');await page.setViewportSize({width:390,height:844});
  mode='empty';await page.goto(url+'/');await page.waitForSelector('.discovery-card');
  assert.equal(await page.locator('#journal-discover').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('#discover-nav-mobile').getAttribute('aria-current'),'page');
  assert.equal(await page.locator('#community h1').textContent(),'모두의 관찰');
  assert.equal(await page.locator('.bound-book').isVisible(),false);
  assert.equal(await page.locator('.discovery-card').count(),13);
  assert.match(await page.locator('.discovery-heading').textContent(),/975/);
  assert.equal(await page.locator('#feed .card').count(),0);
  await page.locator('[data-discovery-photo]').first().click();assert.equal(await page.locator('#detail .viewer-page-nav span').textContent(),'1 / 75');
  await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.hasAttribute('data-discovery-photo'));
  for(const group of [...new Set(catalog.map(p=>p.group))]){
    const link=page.locator('[data-discovery-group="'+group+'"]');assert.equal(await link.getAttribute('href'),'#guide/'+group);assert.equal(await link.locator('small').textContent(),'75');
    await link.click();await page.waitForFunction(()=>document.body.dataset.view==='guide');
    assert.equal(await page.locator('#groups .selected').getAttribute('data-group'),group);assert.match(await page.locator('#result-count').textContent(),/^75 /);assert.equal(await page.locator('.specimen').count(),24);assert.equal(await page.evaluate(()=>document.activeElement.dataset.group),group);
    await page.goBack();await page.waitForSelector('#discover-reference');
  }
  for(const locale of ['ko','ja','ar']){
    await page.locator('#lang').selectOption(locale,{force:true});await page.goto(url+'/#guide/molluscs');await page.waitForFunction(()=>document.querySelectorAll('.specimen').length===24);
    assert.equal(await page.locator('#groups .selected').getAttribute('data-group'),'molluscs');assert.equal(await page.locator('#kingdoms .selected').getAttribute('data-kingdom'),'Animals');
    await page.reload();await page.waitForFunction(()=>document.querySelectorAll('.specimen').length===24);assert.equal(await page.locator('#groups .selected').getAttribute('data-group'),'molluscs');
    assert.equal(await page.locator('#groups').evaluate(e=>{const rail=e.getBoundingClientRect(),choice=e.querySelector('[aria-pressed="true"]').getBoundingClientRect();return choice.left>=rail.left-1&&choice.right<=rail.right+1}),true,'direct link reveals selected subgroup '+locale);
  }
  await page.locator('#lang').selectOption('ko',{force:true});await page.locator('[data-group="all"]').click();assert.equal(new URL(page.url()).hash,'#guide/Animals');await page.reload();await page.waitForFunction(()=>document.querySelectorAll('.specimen').length===24);assert.match(await page.locator('#result-count').textContent(),/^600 /);
  await page.goto(url+'/#guide/ferns');await page.waitForFunction(()=>document.querySelector('#groups .selected')?.dataset.group==='ferns');assert.match(await page.locator('#result-count').textContent(),/^75 /);
  await page.screenshot({path:path.join(output,'guide-subgroup-link.png')});await page.goto(url+'/');await page.waitForSelector('#discover-reference');
  for(const width of [320,390,768,1024]){
    await page.setViewportSize({width,height:844});
    for(const locale of locales){
      await page.locator('#lang').selectOption(locale,{force:true});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'discovery overflow '+width+' '+locale);
    }
    await page.locator('#lang').selectOption('ko',{force:true});await page.evaluate(()=>scrollTo(0,0));
    assert.ok(await page.locator('.discovery-card img').first().evaluate(e=>e.getBoundingClientRect().top<390),'existing photos appear immediately');
    await page.screenshot({path:path.join(output,'discovery-'+width+'.png')});
  }
  await page.locator('.discovery-heading a').click();await page.waitForSelector('#hero');assert.equal(await page.locator('#hero').isVisible(),true);assert.equal(await page.locator('#total-count').textContent(),'975');
  await page.setViewportSize({width:390,height:844});await page.locator('#discover-nav-mobile').click();assert.equal(await page.locator('#discover-reference').isVisible(),true);
  await page.locator('.mobile-upload').click();assert.equal(await page.locator('#dialog').evaluate(e=>e.open),true);await page.keyboard.press('Escape');
  mode='error';await page.reload();await page.locator('#journal-discover').click();await page.waitForSelector('.feed-error');assert.equal(await page.locator('#more-posts').isVisible(),true);await page.waitForSelector('.discovery-card');assert.equal(await page.locator('.discovery-card').count(),13);
  mode='posts';await page.locator('#more-posts').click();await page.waitForSelector('.card');assert.equal(await page.locator('#discover-reference').isVisible(),false);
  mode='filter';channelGallery=false;await page.evaluate(()=>localStorage.setItem('nature-following-v1',JSON.stringify(['forest-observer'])));await page.reload();await page.waitForFunction(()=>document.querySelectorAll('#feed .card').length===4);
  assert.equal(await page.locator('#public-match-count').textContent(),'4 / 4');
  await page.locator('#public-category').selectOption('Plants');assert.equal(await page.locator('#feed .card').count(),2);
  await page.locator('#public-query').fill('잎의 기록');assert.equal(await page.locator('#feed .card').count(),1);assert.equal(await page.locator('#feed .card').getAttribute('data-post-id'),'201');
  await page.locator('#public-query').fill('private-observer');assert.equal(await page.locator('#feed .card').count(),0);assert.equal(await page.locator('#discover-reference').isVisible(),false);
  await page.locator('#public-reset').click();assert.equal(await page.locator('#feed .card').count(),4);assert.equal(await page.evaluate(()=>document.activeElement.id),'public-query');
  await page.locator('#public-query').evaluate(e=>{e.value='고사리';e.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}))});assert.equal(await page.locator('#feed .card').count(),4);
  await page.locator('#public-query').dispatchEvent('compositionend');assert.equal(await page.locator('#feed .card').count(),2);
  await page.locator('#public-category').selectOption('ferns');await page.locator('#feed .public-photo').first().click();assert.equal(await page.locator('#public-viewer-next').isDisabled(),false);await page.locator('#public-viewer-next').click();assert.equal(await page.locator('#public-viewer-title').textContent(),'담장의 고사리');assert.equal(await page.locator('#public-viewer-next').isDisabled(),true);await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.dataset.publicPhoto==='203');
  await page.locator('#journal-following').click();await page.waitForFunction(()=>document.querySelector('#feed').getAttribute('aria-busy')==='false');assert.equal(await page.locator('#public-query').inputValue(),'');assert.equal(await page.locator('#public-category').inputValue(),'all');
  await page.locator('#journal-discover').click();assert.equal(await page.locator('#public-query').inputValue(),'고사리');assert.equal(await page.locator('#public-category').inputValue(),'ferns');
  await page.locator('#public-query').fill('새 고사리');assert.equal(await page.locator('#feed .card').count(),0);assert.equal(await page.locator('#more-posts').isVisible(),true);
  filterPageFail=true;await page.locator('#more-posts').click();await page.waitForSelector('.feed-error');assert.equal(await page.locator('#public-query').inputValue(),'새 고사리');assert.equal(await page.locator('#public-match-count').textContent(),'0 / 4');
  filterPageFail=false;await page.locator('#more-posts').click();await page.waitForSelector('[data-post-id="205"]');assert.equal(await page.locator('#public-match-count').textContent(),'1 / 5');assert.equal(await page.locator('#more-posts').isVisible(),false);
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:844});
    for(const locale of locales){await page.locator('#lang').selectOption(locale,{force:true});assert.equal(await page.locator('#public-query').inputValue(),'새 고사리');assert.equal(await page.locator('#public-category').inputValue(),'ferns');assert.equal(await page.locator('#feed .card').count(),1);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'public search overflow '+width+' '+locale)}
    await page.locator('#lang').selectOption('ko',{force:true});await page.evaluate(()=>scrollTo(0,0));await page.locator('#feed .public-photo img').first().evaluate(e=>e.decode());await page.screenshot({path:path.join(output,'public-search-'+width+'.png')});
  }
  await page.locator('#public-reset').click();await page.locator('#public-category').selectOption('Animals');assert.equal(await page.locator('#feed .card').count(),2);await page.locator('#journal-mine').click();assert.equal(await page.locator('#public-controls').isVisible(),false);await page.locator('#journal-discover').click();assert.equal(await page.locator('#feed .card').count(),2);
  await page.locator('#public-grid-view').click();assert.equal(await page.locator('#public-category').inputValue(),'Animals');assert.equal(await page.locator('#feed .card').count(),2);
  await page.locator('#public-reset').click();assert.equal(await page.locator('#feed .card').count(),5);
  for(const width of [320,390,1024]){
    await page.setViewportSize({width,height:844});
    for(const locale of locales){
      await page.locator('#lang').selectOption(locale,{force:true});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'photo grid overflow '+width+' '+locale);
      assert.equal(await page.locator('#feed').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),width>900?3:2);
      assert.equal(await page.locator('#feed .public-photo img').first().evaluate(e=>getComputedStyle(e).objectFit),'contain');
      assert.equal(await page.locator('#feed .comments').first().isVisible(),false);
      assert.equal(await page.locator('#feed .feed-comment-preview').first().isVisible(),true);
    }
    await page.locator('#lang').selectOption('ko',{force:true});await page.evaluate(()=>scrollTo(0,0));
    await page.locator('#feed .public-photo img').evaluateAll(es=>Promise.all(es.map(e=>e.decode())));
    assert.ok(await page.locator('#feed .public-photo img').evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().top<innerHeight-90).length)>=(width>900?3:4),'gallery exposes multiple photographs in the first viewport');
    await page.screenshot({path:path.join(output,'public-gallery-'+width+'.png')});
  }
  await page.setViewportSize({width:390,height:844});const tabsBeforeGridComments=context.pages().length;
  await page.locator('#feed [data-public-comments="201"]').click();await page.waitForFunction(()=>document.querySelectorAll('#public-viewer .comment').length===2);
  assert.equal(await page.locator('#public-viewer .comments').evaluate(e=>e.open),true);assert.equal(await page.locator('#public-viewer-title').textContent(),'숲의 고사리');assert.equal(context.pages().length,tabsBeforeGridComments);
  await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement.dataset.publicComments==='201');
  const beforeLayoutRequests=requests;await page.locator('#public-list-view').click();assert.equal(await page.locator('#feed .comments').first().isVisible(),true);assert.equal(await page.locator('#feed .feed-comment-preview').first().isVisible(),false);assert.equal(requests,beforeLayoutRequests);
  await page.locator('#public-grid-view').click();await page.reload();await page.waitForFunction(()=>document.querySelectorAll('#feed .card').length===4);assert.equal(await page.locator('body').getAttribute('data-photo-layout'),'grid');assert.equal(await page.locator('#public-grid-view').getAttribute('aria-pressed'),'true');
  await page.setViewportSize({width:390,height:844});
  await page.locator('#guide-nav-mobile').click();await page.locator('#guide').waitFor({state:'visible'});
  await page.locator('.locale-menu summary').click();await page.locator('#lang').selectOption('ar');assert.equal(await page.locator('html').getAttribute('dir'),'rtl');await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(output,'arabic-mobile.png')});
  assert.deepEqual(errors,[]);assert.equal(writes,0);
  console.log(JSON.stringify({passed:true,locales:50,responsiveWidths:7,catalog:catalog.length,githubReadsMocked:requests,externalWrites:writes,errors,output}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.close()});
