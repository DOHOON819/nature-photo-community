import{highlightSearch,searchExcerpt}from'./search-highlight.js?v=journal151';
import{photoKeyStep}from'./photo-keyboard.js?v=journal123';
import{searchClearText}from'./search-clear-words.js?v=journal81';
import{feedRefreshText}from'./feed-refresh-words.js?v=journal81';
import{bindPhotoRetry,bindPhotoPreviews}from'./photo-retry.js?v=journal90';
import{normalizeCommentCount,commentCountText}from'./comment-count.js?v=journal81';
import{FeedScrollMemory}from'./feed-scroll.js?v=journal81';
import{GuideMemory}from'./guide-memory.js?v=journal81';
import{SharedPhotoSearch}from'./shared-search.js?v=journal162';
import{sharedSearchText}from'./shared-search-words.js?v=journal81';
import{initLibrary,refreshLibrary,showLibrary,likeButton,remember,focusLibrary}from'./library.js?v=journal162';
import{searchCatalog}from'./catalog-search.js?v=journal81';
import{routeFromHash,guideHash}from'./journal-route.js?v=journal162';
import{filterPublicPosts,publicTaxonFilter}from'./public-filter.js?v=journal81';
import{discoveryText,photoLayoutText}from'./discovery-words.js?v=journal81';
import{enablePageSwipe}from'./journal-swipe.js?v=journal81';
import{groupIcon,groupDefs}from'./taxonomy.js?v=journal81';
import{FollowingFeed}from'./following-feed.js?v=journal162';
import{readFollowing,validLogin}from'./identity.js?v=journal162';
import{journalText}from'./journal-words.js?v=journal81';
import{observationFacts,initJournal,refreshJournal,renderFollowing,libraryRecords,openRecordPhoto,openPublicPhoto,authorLink,followObserver,observerFollowButton,emptyFeedText,journalRoute,isMine,isChannel,isFollowing}from'./journal.js?v=journal162';
import{localizedName,photographer}from'./names.js?v=journal81';
import{languages,ko,dictionaries}from'./languages.js?v=journal81';
import{parsePost,newPostUrl,getPage}from'./github.js?v=journal162';
const $=s=>document.querySelector(s),escape=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=id=>'<svg class="ui-icon" aria-hidden="true"><use href="#i-'+id+'"/></svg>';
let locale=localStorage.getItem('lang')||'ko',catalog=[],kingdom='All',group='all',limit=24,query='',currentDetail=null,detailSequence=[],detailIndex=0,detailOrigin=null,speciesNames={};
let referenceBusy=false,referenceError=false,guideGroupsExpanded=false;
let posts=[],page=1,more=false,busy=false,loadedCommunity=false,loadError=false,retryReset=false;const comments=new Map();
let photoLayout='grid';try{if(localStorage.getItem('nature-photo-layout-v1')==='list')photoLayout='list'}catch{}
let publicComposing=false,guideComposing=false;
const publicFilters={discover:{category:'all',query:''},following:{category:'all',query:''}};
const activePublicFilter=()=>publicFilters[isFollowing()?'following':'discover'];
const remoteSearch=new SharedPhotoSearch();
const discoverState=()=>remoteSearch.active?{...remoteSearch.snapshot(),items:[...new Map([...posts,...remoteSearch.items].map(p=>[p.id,p])).values()]}:{items:posts,more,busy,error:loadError};
const allPublicPosts=()=>[...discoverState().items,...followingFeed.snapshot().items];
const visiblePublicPosts=()=>filterPublicPosts(isFollowing()?followingFeed.snapshot().items:discoverState().items,activePublicFilter());
async function runSharedSearch(next=false){const work=next?remoteSearch.load():remoteSearch.search(publicFilters.discover.query);render();await work;render();refreshLibrary()}
const followingFeed=new FollowingFeed(getPage,parsePost);let followingSyncPending=false;
const feedScroll=new FeedScrollMemory({mode:()=>document.body.dataset.journal,view:()=>document.body.dataset.view,root:()=>$('#feed'),header:()=>$('.header'),tabs:()=>$('.journal-tabs')});
const guideMemory=new GuideMemory({active:()=>document.body.dataset.view==='guide'?guideHash(kingdom,group):null,root:()=>$('#catalog-grid'),header:()=>$('.header')});let guideRestore=null;
const lang=$('#lang');lang.innerHTML=languages.map(([c,n])=>'<option value="'+c+'">'+n+'</option>').join('');if(!languages.some(([c])=>c===locale))locale='ko';
function tr(s){return(locale==='ko'?ko:dictionaries[locale])?.[s]||s}
const groupLabel=id=>tr(groupDefs.find(x=>x[0]===id)?.[2]||id);
const name=p=>localizedName(p,locale,speciesNames).text;
const nameNote=p=>localizedName(p,locale,speciesNames).kind==='scientific'?(locale==='ko'?'학명 · 한국어 이름 미등록':tr('Scientific name')):'';
function appLanguage(code){
 const supported=languages.some(([locale])=>locale===code)?code:'ko',link=$('link[rel="manifest"]'),href='./manifests/'+supported+'.webmanifest';
 if(link&&link.getAttribute('href')!==href)link.setAttribute('href',href);
 $('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content',journalText(supported,'notebook'));
}
function language(code){locale=code;appLanguage(code);localStorage.setItem('lang',code);lang.value=code;document.documentElement.lang=code;document.documentElement.dir=['ar','he','fa','ur'].includes(code)?'rtl':'ltr';document.title=tr('Photo guide');$('.topnav').setAttribute('aria-label',tr('Photo guide'));$('.mobile-nav').setAttribute('aria-label',tr('Photo guide'));$('#current-language').textContent=languages.find(([c])=>c===code)?.[1]||code;$('.locale-menu').open=false;$('.locale-menu summary').setAttribute('aria-label',tr('Language')+' · '+$('#current-language').textContent);$('#japanese').setAttribute('aria-pressed',code==='ja');$('#korean').setAttribute('aria-pressed',code==='ko');$('.brand').setAttribute('aria-label',journalText(locale,'notebook'));$('#kingdoms').setAttribute('aria-label',tr('Category'));lang.setAttribute('aria-label',tr('Language'));$('#close').setAttribute('aria-label',tr('Close'));$('#detail-close').setAttribute('aria-label',tr('Close'));$('#guide-query').placeholder=tr('Search by name');document.querySelectorAll('[data-t]').forEach(e=>e.textContent=tr(e.dataset.t));document.querySelectorAll('#category option').forEach(e=>e.textContent=groupLabel(e.value));renderCatalog();revealGuideGroup(false);render();hero();refreshJournal();if(currentDetail)renderDetail(currentDetail);refreshLibrary()}
lang.onchange=()=>language(lang.value);$('#japanese').onclick=()=>language('ja');$('#korean').onclick=()=>language('ko');
function rememberGuideSelection(){if(document.body.dataset.view==='guide')history.replaceState(history.state,'',guideHash(kingdom,group))}
function applyGuideRoute(){
 const route=routeFromHash(location.hash);
 if(route.guide){
  const previous=guideHash(kingdom,group),next=guideHash(route.guide.kingdom,route.guide.group);
  if(document.body.dataset.view!=='guide'||previous!==next){
   guideMemory.remember(previous,{query,limit});guideMemory.cancel();
   const saved=guideMemory.get(next);guideComposing=false;kingdom=route.guide.kingdom;group=route.guide.group;query=saved?.query||'';limit=saved?.limit||24;$('#guide-query').value=query;guideRestore=saved?next:null;renderCatalog();
  }
 }
 return route;
}
function revealGuideGroup(focus=true){const choice=$('#groups [aria-pressed="true"]'),rail=$('#groups');if(!choice)return;if(focus)choice.focus({preventScroll:true});const box=rail.getBoundingClientRect(),item=choice.getBoundingClientRect();if(item.left<box.left)rail.scrollLeft+=item.left-box.left-4;else if(item.right>box.right)rail.scrollLeft+=item.right-box.right+4}
window.addEventListener('resize',()=>{if(document.body.dataset.view==='guide'&&!guideGroupsExpanded)revealGuideGroup(false)});
function updateGuideGroups(){$('#groups').setAttribute('aria-label',tr('Groups'));const button=$('#guide-groups-toggle'),label=tr('Groups')+' · '+tr(guideGroupsExpanded?'Close':'All');$('.group-row').dataset.expanded=String(guideGroupsExpanded);button.setAttribute('aria-expanded',String(guideGroupsExpanded));button.setAttribute('aria-label',label);button.title=label;button.innerHTML=icon(guideGroupsExpanded?'close':'grid')}
$('#guide-groups-toggle').onclick=()=>{guideGroupsExpanded=!guideGroupsExpanded;updateGuideGroups();if(!guideGroupsExpanded)revealGuideGroup(false)};
$('#groups').addEventListener('keydown',event=>{if(event.key==='Escape'&&guideGroupsExpanded){event.preventDefault();guideGroupsExpanded=false;updateGuideGroups();revealGuideGroup(false);$('#guide-groups-toggle').focus({preventScroll:true})}});
function setKingdom(k){guideGroupsExpanded=false;kingdom=k;group='all';limit=24;rememberGuideSelection();renderCatalog();$('#groups').scrollLeft=0;document.querySelector('[data-kingdom="'+k+'"]').focus({preventScroll:true})}
function filteredCatalog(){return searchCatalog(catalog,speciesNames,{kingdom,group,query})}
function renderCatalog(){
 updateGuideSearch();updateGuideGroups();
 const groupScroll=$('#groups').scrollLeft;
 $('#total-count').textContent=catalog.length?new Intl.NumberFormat(locale).format(catalog.length):'—';
 $('#kingdoms').innerHTML=['All','Plants','Animals','Fungi'].map(k=>`<button class="kingdom ${k===kingdom?'selected':''}" data-kingdom="${k}" aria-pressed="${k===kingdom}"><span class="kingdom-icon">${icon({All:'grid',Plants:'leaf',Animals:'paw',Fungi:'mushroom'}[k])}</span><span class="kingdom-label">${escape(tr(k))}</span><span class="kingdom-count">${catalog.length?catalog.filter(p=>k==='All'||p.kingdom===k).length:'—'}</span></button>`).join('');
 $('#kingdoms').querySelectorAll('button').forEach(b=>b.onclick=()=>setKingdom(b.dataset.kingdom));
 const defs=groupDefs.filter(x=>kingdom==='All'||x[1]===kingdom);$('#groups').innerHTML=[['all',kingdom,'All'],...defs].map(([id,k,label])=>`<button class="group ${group===id?'selected':''}" data-group="${id}" aria-pressed="${group===id}">${icon(groupIcon(id))}<span class="group-label">${escape(tr(label))}</span><span class="group-count">${catalog.length?catalog.filter(p=>(kingdom==='All'||p.kingdom===kingdom)&&(id==='all'||p.group===id)).length:'—'}</span></button>`).join('');
 $('#groups').scrollLeft=groupScroll;
 $('#groups').querySelectorAll('button').forEach(b=>b.onclick=()=>{const wasExpanded=guideGroupsExpanded;guideGroupsExpanded=false;group=b.dataset.group;if(kingdom==='All'&&group!=='all')kingdom=groupDefs.find(([id])=>id===group)[1];limit=24;rememberGuideSelection();renderCatalog();revealGuideGroup();if(wasExpanded)$('#groups').scrollIntoView({block:'nearest',behavior:'instant'})});
 const filtered=filteredCatalog();
 $('#current-title').textContent=kingdom==='All'?tr('All'):tr(kingdom)+' / '+(group==='all'?tr('All'):groupLabel(group));$('#result-count').textContent=(catalog.length?filtered.length:'—')+' '+tr('Species');
 $('#catalog-grid').innerHTML=filtered.slice(0,limit).map(p=>`<article class="specimen"><button class="photo-button" data-photo="${p.id}" aria-label="${escape(groupLabel(p.group)+' · '+name(p)+(name(p)!==p.scientificName?' · '+p.scientificName:''))}"><div class="specimen-label"><span class="group-badge">${icon(groupIcon(p.group))}<span>${escape(groupLabel(p.group))}</span></span></div><div class="photo-frame photo-preview-frame"><img src="${p.image}" alt="${escape(name(p))}" loading="lazy" width="640" height="520"></div><div class="specimen-body"><h3${name(p)===p.scientificName?' class="scientific-name" lang="la" dir="ltr"':''}>${highlightSearch(name(p),query)}</h3>${nameNote(p)?`<span class="name-note">${escape(nameNote(p))}</span>`:``}${name(p)!==p.scientificName?`<p class="latin" lang="la" dir="ltr">${highlightSearch(p.scientificName,query)}</p>`:``}<span class="specimen-arrow">${icon('arrow')}</span></div></button>${likeButton('catalog',p)}<div class="photo-credit"><a href="${p.photoSource}" target="_blank" rel="noopener">${escape(tr('Photo credit'))}: ${escape(photographer(p.attribution))} · ${escape(p.license.toUpperCase())}</a></div></article>`).join('');
 bindPhotoPreviews($('#catalog-grid'),{message:tr('Could not load photos.'),selector:'[data-photo]'});
 $('#catalog-grid').querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>openDetail(Number(b.dataset.photo),b));
 $('#catalog-status').textContent=catalog.length&&!filtered.length?tr('No results'):'';$('#catalog-status').hidden=!catalog.length||!!filtered.length;$('#more-catalog').hidden=filtered.length<=limit;
}
function hero(){if(!catalog.length)return;const picks=[catalog.find(p=>p.id===82574)||catalog.find(p=>p.group==='ferns'),catalog.find(p=>p.group==='insects'),catalog.find(p=>p.group==='fungi')];['#hero-large','#hero-small-a','#hero-small-b'].forEach((selector,i)=>{const p=picks[i]||catalog[i];const b=$(selector);b.innerHTML=`<img src="${p.image}" alt="${escape(name(p))}" fetchpriority="${i===0?'high':'auto'}"><span class="hero-caption"><small>${escape(groupLabel(p.group))}</small><strong>${escape(name(p))}</strong></span>`;b.setAttribute('aria-label',name(p));b.onclick=()=>openDetail(p.id,b)})}
function renderDetail(p){const scientific=name(p)===p.scientificName;$('#detail-content').innerHTML=`<div class="detail-topline">${icon('leaf')}<span>${escape(tr('Photo guide'))}</span></div><div class="detail-layout"><div class="detail-photo-page"><div class="detail-photo-heading"><span>${escape(groupLabel(p.group))}</span>${icon(groupIcon(p.group))}</div><div class="detail-photo-mount" role="group" aria-label="${escape(tr('Photo')+': '+name(p))}"><img class="detail-image" src="${p.image}" alt="${escape(name(p))}"><span class="photo-corner a" aria-hidden="true"></span><span class="photo-corner b" aria-hidden="true"></span></div><p class="detail-photo-caption" lang="la" dir="ltr">${escape(p.scientificName)}</p></div><div class="detail-info"><span class="eyebrow">${escape(tr(p.kingdom))} / ${escape(groupLabel(p.group))}</span><h2 id="detail-title"${scientific?' class="scientific-name" lang="la" dir="ltr"':''}>${escape(name(p))}</h2>${scientific?`<span class="name-note">${escape(nameNote(p)||tr('Scientific name'))}</span>`:`<p class="latin"><span class="detail-latin-label">${escape(tr('Scientific name'))}</span><bdi lang="la" dir="ltr">${escape(p.scientificName)}</bdi></p>`}<dl><div><dt>${escape(tr('Photo credit'))}</dt><dd>${escape(photographer(p.attribution))}</dd></div><div><dt>${escape(tr('License'))}</dt><dd><a href="${p.licenseUrl}" target="_blank" rel="noopener">${escape(p.license.toUpperCase())}</a></dd></div></dl><div class="detail-actions"><a class="primary" href="${p.source}" target="_blank" rel="noopener">${escape(tr('View source'))} <span aria-hidden="true">↗</span></a><a class="secondary" href="${p.photoSource}" target="_blank" rel="noopener">${escape(tr('Photo'))} <span aria-hidden="true">↗</span></a></div></div></div><nav class="viewer-page-nav detail-page-nav" aria-label="${escape(tr('Photo guide'))}"><button id="detail-prev" aria-label="${escape(journalText(locale,'previous'))}" ${detailIndex===0?'disabled':''}>${document.documentElement.dir==='rtl'?'→':'←'}</button><div class="library-viewer-actions"><span role="status" aria-live="polite">${new Intl.NumberFormat(locale).format(detailIndex+1)} / ${new Intl.NumberFormat(locale).format(detailSequence.length)}</span>${likeButton('catalog',p,'detail-like')}</div><button id="detail-next" aria-label="${escape(journalText(locale,'next'))}" ${detailIndex===detailSequence.length-1?'disabled':''}>${document.documentElement.dir==='rtl'?'←':'→'}</button></nav>`;bindPhotoRetry($('#detail .detail-photo-mount'),{message:tr('Could not load photos.'),retry:journalText(locale,'retry')});$('#detail-prev').onclick=()=>moveDetail(-1);$('#detail-next').onclick=()=>moveDetail(1)}
function openDetail(id,origin,sequence=null){
 currentDetail=catalog.find(p=>p.id===id);if(!currentDetail)return;
 const fromGrid=!!origin?.closest('#catalog-grid');detailOrigin=sequence?'library':fromGrid?'catalog':origin?.id;
 detailSequence=sequence|| (fromGrid?filteredCatalog():catalog.filter(p=>p.group===currentDetail.group));detailIndex=detailSequence.findIndex(p=>p.id===id);
 if(detailIndex<0){detailSequence=[currentDetail];detailIndex=0}
 remember('catalog',currentDetail);renderDetail(currentDetail);$('#detail').showModal();
}
function moveDetail(step){
 const next=detailIndex+step;if(next<0||next>=detailSequence.length)return;
 const focusId=document.activeElement?.id;detailIndex=next;currentDetail=detailSequence[next];remember('catalog',currentDetail);renderDetail(currentDetail);
 const control=focusId?document.getElementById(focusId):null;(control&&!control.disabled?control:$('#detail')).focus({preventScroll:true});
}
$('#detail').tabIndex=-1;
enablePageSwipe($('#detail'),'.detail-photo-mount',moveDetail);
$('#detail').addEventListener('keydown',event=>{const step=photoKeyStep(event,document.documentElement.dir==='rtl');if(step){event.preventDefault();moveDetail(step)}});
$('#detail-close').onclick=()=>$('#detail').close();
$('#detail').addEventListener('close',()=>{
 if(currentDetail&&detailOrigin==='library')focusLibrary('catalog',currentDetail.id);
 if(currentDetail&&document.body.dataset.view==='guide'){
  if(detailOrigin==='catalog'){const index=filteredCatalog().findIndex(p=>p.id===currentDetail.id);if(index>=0){limit=Math.max(limit,Math.ceil((index+1)/24)*24);renderCatalog();document.querySelector('[data-photo="'+currentDetail.id+'"]')?.focus()}}
  else if(detailOrigin)document.getElementById(detailOrigin)?.focus({preventScroll:true});
 }
 currentDetail=null;detailSequence=[];detailIndex=0;detailOrigin=null;
});
function updateGuideSearch(){const clear=$('#guide-clear'),label=searchClearText(locale);clear.hidden=!$('#guide-query').value;clear.setAttribute('aria-label',label);clear.title=label}
function clearGuideSearch(){guideComposing=false;query='';$('#guide-query').value='';limit=24;renderCatalog();$('#guide-query').focus({preventScroll:true})}
const searchGuide=e=>{updateGuideSearch();if(e.isComposing||guideComposing)return;query=$('#guide-query').value;limit=24;renderCatalog()};
$('#guide-query').oninput=searchGuide;$('#guide-query').addEventListener('compositionstart',()=>guideComposing=true);$('#guide-query').addEventListener('compositionend',event=>{guideComposing=false;searchGuide(event)});
$('#guide-query').addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.isComposing&&!guideComposing&&$('#guide-query').value){event.preventDefault();clearGuideSearch()}});$('#guide-clear').onclick=clearGuideSearch;
$('#more-catalog').onclick=()=>{limit+=24;renderCatalog()};$('#browse').onclick=()=>$('#guide').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
function syncNavigation(){
 const shared=document.body.dataset.view==='community';for(const type of ['discover','guide','community','library'])for(const suffix of ['','-mobile']){const b=$('#'+type+'-nav'+suffix),active=type==='library'?document.body.dataset.view==='library':type==='guide'?document.body.dataset.view==='guide':shared&&(type==='community'?isMine():!isMine());b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
}
function renderDiscovery(){
 renderReferenceNotice();
 const host=$('#discover-reference'),visible=document.body.dataset.view==='community'&&!isMine()&&!isFollowing()&&!isChannel()&&!posts.length&&!remoteSearch.active&&catalog.length>0;host.hidden=!visible;if(!visible){host.replaceChildren();return}
 const picks=groupDefs.map(([group])=>catalog.find(p=>p.group===group)).filter(Boolean);
 host.innerHTML=`<div class="discovery-heading"><div><h2>${escape(tr('Photo guide'))}</h2><span>${new Intl.NumberFormat(locale).format(catalog.length)} ${escape(tr('Species'))}</span></div><a class="secondary" href="#guide">${escape(tr('Browse living things'))} ${icon('arrow')}</a></div><div id="discovery-grid">${picks.map(p=>`<article class="discovery-card"><a class="discovery-category discovery-group-link" href="${guideHash(p.kingdom,p.group)}" data-discovery-group="${p.group}" aria-label="${escape(groupLabel(p.group))}: ${catalog.filter(entry=>entry.group===p.group).length} ${escape(tr('Species'))}">${icon(groupIcon(p.group))}<span>${escape(groupLabel(p.group))}</span><small>${new Intl.NumberFormat(locale).format(catalog.filter(entry=>entry.group===p.group).length)}</small>${icon('arrow')}</a><button id="discovery-photo-${p.id}" data-discovery-photo="${p.id}" aria-label="${escape(name(p))}"><img src="${p.image}" alt="" loading="lazy"><strong>${escape(name(p))}</strong></button><a class="discovery-credit" href="${p.photoSource}" target="_blank" rel="noopener">${escape(tr('Photo credit'))}: ${escape(photographer(p.attribution))} · ${escape(p.license.toUpperCase())}</a></article>`).join('')}</div>`;
 host.querySelectorAll('[data-discovery-photo]').forEach(button=>button.onclick=()=>openDetail(Number(button.dataset.discoveryPhoto),button));
 host.querySelectorAll('a[href^="#guide"]').forEach(link=>link.onclick=()=>{const route=routeFromHash(link.hash);if(route.guide)guideMemory.clear(guideHash(route.guide.kingdom,route.guide.group))});
}
function view(which,scroll=true){
 if(which!==document.body.dataset.view||routeFromHash(location.hash).mode!==document.body.dataset.journal)feedScroll.remember();
 if(document.body.dataset.view==='guide'&&which!=='guide'){guideMemory.remember(guideHash(kingdom,group),{query,limit});guideMemory.cancel()}
 const shared=which==='community',inLibrary=which==='library';document.title=shared?$('#community h1').textContent:tr('Photo guide');document.body.dataset.view=which;$('#hero').hidden=which!=='guide';$('#guide').hidden=which!=='guide';$('#community').hidden=!shared;$('#library').hidden=!inLibrary;if(inLibrary)showLibrary(routeFromHash(location.hash).library);
 syncNavigation();renderDiscovery();
 if((shared||(inLibrary&&routeFromHash(location.hash).library==='all'))&&!loadedCommunity){loadedCommunity=true;load(true)}
 const restored=which==='guide'&&guideRestore?guideMemory.restore(guideRestore):false;guideRestore=null;
 if(scroll&&!restored){$(inLibrary?'#library':shared?'#community':'#guide').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
 return restored;
}
$('#global-search').onclick=()=>{location.hash='search';view('library');$('#library-query').focus({preventScroll:true})};
for(const suffix of ['','-mobile']){$('#library-nav'+suffix).onclick=()=>{location.hash='library';view('library')};$('#discover-nav'+suffix).onclick=()=>{location.hash='observations';view('community');journalRoute()};$('#guide-nav'+suffix).onclick=()=>{const hash=guideHash(kingdom,group);if(location.hash===hash)view('guide');else location.hash=hash};$('#community-nav'+suffix).onclick=()=>{location.hash='notebook';view('community');journalRoute()}}
window.addEventListener('hashchange',()=>{const route=applyGuideRoute(),restored=view(route.view,!!route.guide);journalRoute();if(route.guide)revealGuideGroup(!restored)});
document.addEventListener('click',e=>{if(e.target.closest('[data-open-upload]'))$('#dialog').showModal();if(!e.target.closest('.locale-menu'))$('.locale-menu').open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('.locale-menu').open=false});
async function load(reset=false){
 if(busy)return;busy=true;loadError=false;retryReset=reset;$('#feed').setAttribute('aria-busy','true');$('#more-posts').disabled=true;render();
 try{const result=await getPage('/issues?state=open&sort=created&direction=desc',reset?1:page,reset);const incoming=result.items.map(parsePost).filter(Boolean);posts=reset?incoming:[...posts,...incoming.filter(p=>!posts.some(x=>x.id===p.id))];page=reset?2:page+1;more=result.more}
 catch{loadError=true}
 finally{busy=false;$('#feed').setAttribute('aria-busy','false');$('#more-posts').disabled=false;render();renderFollowing();refreshLibrary()}
}
function syncPhotoLayout(){
 document.body.dataset.photoLayout=photoLayout;
 document.querySelectorAll('[data-photo-layout-mode]').forEach(button=>{const mode=button.dataset.photoLayoutMode;button.setAttribute('aria-pressed',String(photoLayout===mode));button.setAttribute('aria-label',photoLayoutText(locale,mode));button.title=photoLayoutText(locale,mode)});
 document.querySelectorAll('.public-layout-buttons').forEach(group=>group.setAttribute('aria-label',tr('Photo')));
}
document.addEventListener('click',event=>{const next=event.target.closest('[data-photo-layout-mode]')?.dataset.photoLayoutMode;if(!['grid','list'].includes(next))return;photoLayout=next;try{localStorage.setItem('nature-photo-layout-v1',next)}catch{}syncPhotoLayout()});
function renderPublicControls(state,shown){
 syncPhotoLayout();
 const controls=$('#public-controls'),filter=activePublicFilter(),active=filter.category!=='all'||filter.query.trim();
 controls.hidden=isMine()||isChannel()||(isFollowing()&&!state.items.length&&!active);controls.classList.toggle('public-empty-search',!state.items.length&&!active);controls.classList.toggle('public-browsing',!active);if(controls.hidden)return;
 const input=$('#public-query');input.placeholder=discoveryText(locale,0);input.setAttribute('aria-label',discoveryText(locale,0));if(!publicComposing&&input.value!==filter.query)input.value=filter.query;
 const refresh=$('#feed-refresh');refresh.hidden=!isFollowing()&&remoteSearch.active;refresh.disabled=state.busy;refresh.setAttribute('aria-busy',String(state.busy));refresh.setAttribute('aria-label',feedRefreshText(locale));refresh.title=feedRefreshText(locale);
 const submit=$('#public-search-submit');submit.hidden=isFollowing();submit.disabled=state.busy||!filter.query.trim();submit.setAttribute('aria-label',sharedSearchText(locale));submit.title=sharedSearchText(locale);
 $('#public-search-scope').hidden=!filter.query.trim();$('#public-search-scope').textContent=!isFollowing()&&remoteSearch.active?sharedSearchText(locale)+' · '+tr('Title')+' · '+tr('Description'):discoveryText(locale,1);$('#public-match-count').textContent=new Intl.NumberFormat(locale).format(shown.length)+' / '+new Intl.NumberFormat(locale).format(state.items.length);
 const option=(id,label)=>`<option value="${id}">${escape(label)} · ${new Intl.NumberFormat(locale).format(filterPublicPosts(state.items,{category:id}).length)}</option>`;
 $('#public-category').innerHTML=option('all',tr('All'))+['Plants','Animals','Fungi'].map(kingdom=>`<optgroup label="${escape(tr(kingdom))}">${option(kingdom,tr(kingdom))}${groupDefs.filter(([,k])=>k===kingdom&&kingdom!=='Fungi').map(([id,,label])=>option(id,tr(label))).join('')}</optgroup>`).join('')+option('Other',tr('Other'));
 $('#public-category').value=filter.category;$('#public-category').setAttribute('aria-label',tr('Category'));
 $('#public-clear').hidden=!filter.query;$('#public-clear').setAttribute('aria-label',searchClearText(locale));$('#public-clear').title=searchClearText(locale);
 $('#public-reset').hidden=filter.category==='all';$('#public-reset').setAttribute('aria-label',discoveryText(locale,2));$('#public-reset').title=discoveryText(locale,2);$('#public-reset span').textContent=discoveryText(locale,2);
}
const searchPublic=event=>{if(event.isComposing||publicComposing)return;activePublicFilter().query=$('#public-query').value;if(!isFollowing()&&remoteSearch.query!==activePublicFilter().query.trim())remoteSearch.clear();render()};
$('#feed-refresh').onclick=()=>isFollowing()?loadFollowing(true):load(true);
$('#public-query').addEventListener('input',searchPublic);$('#public-query').addEventListener('compositionstart',()=>{publicComposing=true});$('#public-query').addEventListener('compositionend',event=>{publicComposing=false;searchPublic(event)});
$('#public-category').onchange=()=>{activePublicFilter().category=$('#public-category').value;render()};
$('#public-controls').onsubmit=event=>{event.preventDefault();if(publicComposing)return;if(!isFollowing()&&publicFilters.discover.query.trim())runSharedSearch();$('#public-query').blur();$('#feed').scrollIntoView({block:'start',behavior:'instant'})};
function clearPublicQuery(){activePublicFilter().query='';if(!isFollowing())remoteSearch.clear();render();$('#public-query').focus({preventScroll:true})}
$('#public-clear').onclick=clearPublicQuery;
$('#public-query').addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.isComposing&&!publicComposing&&$('#public-query').value){event.preventDefault();clearPublicQuery()}});
$('#public-reset').onclick=()=>{Object.assign(activePublicFilter(),{query:'',category:'all'});if(!isFollowing())remoteSearch.clear();render();$('#public-query').focus({preventScroll:true})};
function publicTaxonomyButton(post){
 const key=publicTaxonFilter(post),label=post.group?groupLabel(post.group):tr(post.category);
 return `<button type="button" class="post-taxonomy" data-public-taxon="${escape(key)}" aria-pressed="${activePublicFilter().category===key}" aria-label="${escape(tr('Category')+' · '+label)}">${icon(groupIcon(post.group||post.category))}<span>${escape(label)}</span></button>`;
}
$('#feed').addEventListener('click',event=>{const button=event.target.closest('[data-public-taxon]');if(!button)return;const filter=activePublicFilter();filter.category=filter.category===button.dataset.publicTaxon?'all':button.dataset.publicTaxon;render();$('#public-category').focus({preventScroll:true});$('#public-controls').scrollIntoView({block:'start',behavior:'instant'})});
function loadingPhotoCards(){return '<progress class="feed-loading-progress" aria-label="'+escape(tr('Photo'))+'"></progress>'+Array.from({length:3},(_,i)=>'<div class="feed-placeholder'+(i===2?' extra':'')+'" aria-hidden="true"><div class="feed-placeholder-author"><span></span><i></i></div><div class="feed-placeholder-photo">'+icon('photos')+'</div><div class="feed-placeholder-notes"><i></i><i></i></div></div>').join('')}
function render(){renderDiscovery();const feed=$('#feed'),state=isFollowing()?followingFeed.snapshot():discoverState();$('#more-posts').textContent=state.error?journalText(locale,'retry'):tr('Load more');$('#more-posts').hidden=(!state.more&&!state.error)||isMine()||isChannel();const shown=filterPublicPosts(state.items,activePublicFilter());renderPublicControls(state,shown);feed.hidden=isMine()||isChannel();feed.setAttribute('aria-busy',String(state.busy));$('#more-posts').disabled=state.busy;if(isFollowing()&&!state.count){feed.innerHTML='';return}feed.innerHTML=(state.error?'<div class="feed-error"><div class="feed-error-message" role="status">'+icon('info')+'<span>'+escape(tr('Could not load photos.'))+'</span></div><button type="button" class="secondary" id="feed-retry">'+icon('refresh')+'<span>'+escape(journalText(locale,'retry'))+'</span></button></div>':'')+(shown.length?shown.map(p=>{const excerpt=searchExcerpt(p.description,activePublicFilter().query)||searchExcerpt(p.location,activePublicFilter().query);return`<article class="card" data-post-id="${p.id}"><header class="post-observer">${authorLink(p,activePublicFilter().query)}${observerFollowButton(p)}</header><button class="public-photo" data-public-photo="${p.id}" ${excerpt?`aria-describedby="feed-search-excerpt-${p.id}"`:""} aria-label="${escape(tr('Photo'))}: ${escape(p.title)}"><img loading="lazy" src="${escape(p.image)}" alt="${escape(p.title)}"><span class="photo-zoom-mark" aria-hidden="true">${icon('search')}</span></button><div class="body"><div class="post-caption-meta">${publicTaxonomyButton(p)}${p.createdAt&&Number.isFinite(Date.parse(p.createdAt))?`<time datetime="${escape(p.createdAt)}">${escape(new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(p.createdAt)))}</time>`:''}</div><div class="post-heading"><h2 dir="auto">${highlightSearch(p.title,activePublicFilter().query)}</h2></div>${observationFacts(p,activePublicFilter().query)}${p.description?`<p dir="auto">${highlightSearch(p.description,activePublicFilter().query)}</p>`:''}${excerpt?`<div class="photo-search-excerpt" id="feed-search-excerpt-${p.id}" dir="auto">${excerpt}</div>`:""}<div class="post-actions">${likeButton('public',p)}<button type="button" class="feed-comment-preview" data-public-comments="${p.id}" aria-haspopup="dialog" aria-label="${escape(tr('Show comments')+': '+p.title)}">${icon('comment')}<span>${escape(tr('Comments'))}</span>${commentBadge(p)}</button></div>${commentThread(p)}</div></article>`}).join(''):(state.error?'':state.busy?loadingPhotoCards():(activePublicFilter().category!=='all'||activePublicFilter().query.trim()?`<p class="public-empty-note">${escape(tr('No results'))}</p>`:isFollowing()?`<div class="empty">${icon('leaf')}<p>${escape(emptyFeedText(state.more))}</p><button class="primary" data-open-upload>${escape(tr('Upload a photo'))}</button></div>`:`<p class="public-empty-note">${escape(journalText(locale,'noPosts'))}</p>`)));feed.querySelectorAll('[data-follow-author]').forEach(button=>button.onclick=()=>{const postId=button.closest('[data-post-id]').dataset.postId;if(followObserver(button.dataset.followAuthor)){const next=document.querySelector('[data-post-id="'+postId+'"] [data-follow-author]')||(isFollowing()?$('#journal-following'):$('#journal-discover'));next?.focus({preventScroll:true})}});if($('#feed-retry'))$('#feed-retry').onclick=loadPublicPage;bindPhotoPreviews(feed,{message:tr('Could not load photos.')});bindComments(feed)}
function commentThread(p,scope='feed'){return `<details class="comments" data-id="${p.id}" ${commentState(p.id)[scope==='viewer'?'viewerOpen':'open']?'open':''}><summary ${scope==='viewer'?'id="public-comments-toggle"':''}><span class="comments-summary-label">${icon('comment')}<span>${escape(tr('Comments'))}</span></span><span class="comments-summary-end">${commentBadge(p,'comment-count')}<span class="comments-chevron">${icon('arrow')}</span></span></summary><div class="comment-toolbar"><button type="button" class="refresh-comments" ${scope==='viewer'?'id="public-comments-refresh"':''}>${icon('refresh')}<span>${escape(journalText(locale,'refreshComments'))}</span></button></div><div class="comment-list"></div><div class="comment-status" role="status" aria-live="polite"></div><button type="button" class="more-comments" ${scope==='viewer'?'id="public-comments-more"':''} hidden>${escape(tr('Load more'))}</button><p class="comment-compose"><a class="button" href="${escape(p.url)}#new_comment_field" target="_blank" rel="noopener">${escape(tr('Add a comment'))} · GitHub</a></p></details>`}
function bindComments(root,scope='feed'){
 root.querySelectorAll('details.comments').forEach(d=>{const id=Number(d.dataset.id);d.ontoggle=()=>{if(!d.isConnected)return;const state=commentState(id);state[scope==='viewer'?'viewerOpen':'open']=d.open;if(d.open&&!state.loaded&&!state.busy&&!state.error)loadComments(id)};d.querySelector('.more-comments').onclick=()=>loadComments(id);d.querySelector('.refresh-comments').onclick=()=>loadComments(id,true);renderComments(id)});
}
function revealComments(root){const discussion=root.querySelector('.comments');discussion.dataset.reveal='true';discussion.open=true;discussion.querySelector('summary').focus({preventScroll:true});renderComments(Number(discussion.dataset.id))}

function commentState(id){if(!comments.has(id))comments.set(id,{items:[],page:1,more:false,busy:false,error:false,loaded:false,open:false,retryRefresh:false,lastAttempt:0});return comments.get(id)}
function commentBadge(post,extra=''){
 const total=normalizeCommentCount(post.commentsCount),value=commentCountText(total,comments.get(post.id),locale);
 return `<span class="discussion-count ${extra}" data-comment-count="${post.id}" data-comment-total="${total??''}" dir="ltr" aria-hidden="true" ${value===null?'hidden':''}>${value??''}</span>`;
}
function syncCommentCounts(id=null){
 document.querySelectorAll(id===null?'[data-comment-count]':'[data-comment-count="'+id+'"]').forEach(badge=>{
  const total=badge.dataset.commentTotal===''?null:Number(badge.dataset.commentTotal),value=commentCountText(total,comments.get(Number(badge.dataset.commentCount)),locale);
  badge.hidden=value===null;badge.textContent=value??'';
  const control=badge.closest('button,summary');if(!control)return;
  const base=control.dataset.commentLabel||(control.dataset.commentLabel=control.getAttribute('aria-label')||tr('Comments'));
  control.setAttribute('aria-label',base+(value===null?'':(control.tagName==='SUMMARY'?' ':' · '+tr('Comments')+' ')+value));
 });
}
function renderComments(id){
 syncCommentCounts(id);
 const state=commentState(id);document.querySelectorAll('details.comments[data-id="'+id+'"]').forEach(d=>{
 const list=d.querySelector('.comment-list'),scroll=list.scrollTop;list.setAttribute('aria-busy',String(state.busy));list.setAttribute('aria-label',tr('Comments'));list.tabIndex=state.items.length?0:-1;
 list.innerHTML=state.items.length?state.items.map(c=>{
  const login=String(c.user?.login||'GitHub'),identity=`<span class="comment-avatar" aria-hidden="true">${escape(Array.from(login)[0])}</span><strong dir="ltr">${escape(login)}</strong>`,author=validLogin(login)?`<a class="comment-author" href="#channel/${encodeURIComponent(login)}" aria-label="${escape(login+' · '+journalText(locale,'openChannel'))}">${identity}</a>`:`<span class="comment-author">${identity}</span>`;
  const date=c.created_at&&Number.isFinite(Date.parse(c.created_at))?`<time datetime="${escape(c.created_at)}">${escape(new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(c.created_at)))}</time>`:'';
  return `<article class="comment"><header>${author}${date}</header><p dir="auto">${escape(c.body)}</p></article>`;
 }).join(''):state.loaded?`<p class="comments-empty">${escape(tr('No comments yet.'))}</p>`:'';
 list.scrollTop=scroll;const status=d.querySelector('.comment-status');status.innerHTML=state.error?`<p class="comment-error">${escape(tr('Could not load comments.'))}</p>`:state.busy?`<progress aria-label="${escape(tr('Comments'))}"></progress>`:'';
 const button=d.querySelector('.more-comments');button.hidden=!state.more&&!state.error;button.disabled=state.busy;button.textContent=state.error?journalText(locale,'retry'):tr('Load more');
 const refresh=d.querySelector('.refresh-comments');refresh.disabled=state.busy;refresh.setAttribute('aria-busy',String(state.busy));
 if(d.dataset.reveal&&d.open&&d.closest('dialog[open]')){d.scrollIntoView({block:'start',behavior:'instant'});if(!state.busy&&(state.loaded||state.error))delete d.dataset.reveal}
 });
}
async function loadComments(id,refresh=false){
 const state=commentState(id);if(state.busy)return;refresh=refresh||state.retryRefresh;const page=refresh?1:state.page;state.busy=true;state.error=false;state.lastAttempt=Date.now();renderComments(id);
 try{
  const result=await getPage('/issues/'+id+'/comments',page,refresh),merged=refresh?[]:[...state.items];
  for(const item of result.items){const index=item.id==null?-1:merged.findIndex(c=>c.id===item.id);if(index<0)merged.push(item);else merged[index]=item}
  state.items=merged;state.page=page+1;state.more=result.more;state.loaded=true;state.retryRefresh=false;
 }catch{state.error=true;state.retryRefresh=refresh}finally{state.busy=false;renderComments(id)}
}

$('#open').onclick=()=>$('#dialog').showModal();$('#close').onclick=()=>$('#dialog').close();$('#more-posts').onclick=loadPublicPage;$('#upload').onsubmit=e=>{e.preventDefault();const f=e.currentTarget;window.open(newPostUrl({title:f.elements.title.value,category:({flowering:'Plants',conifers:'Plants',ferns:'Plants',mosses:'Plants',mammals:'Mammals',reptiles:'Reptiles',birds:'Birds',amphibians:'Amphibians',fish:'Fish',insects:'Insects',arachnids:'Other',molluscs:'Other',fungi:'Fungi'})[f.elements.category.value],group:f.elements.category.value,description:f.elements.description.value,instruction:tr('Attach your photo on the next GitHub page, then submit.')}),'_blank','noopener');$('#dialog').close()};
function refreshVisibleComments(){
 if(document.body.dataset.view!=='community')return;const root=$('#public-viewer[open]')||(!$('#feed').hidden?$('#feed'):null);if(!root)return;
 const visible=[...root.querySelectorAll('.comments[open]')].filter(details=>{const r=details.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight});let refreshed=0;for(const details of visible){const id=Number(details.dataset.id),state=commentState(id);if(state.loaded&&state.page===2&&!state.busy&&!state.error&&Date.now()-state.lastAttempt>15000){loadComments(id,true);if(++refreshed===2)break}}
}
window.addEventListener('focus',refreshVisibleComments);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshVisibleComments()});
initLibrary({referencePending:()=>!catalog.length&&(referenceBusy||referenceError),locale:()=>locale,tr,groupLabel,openChannel:()=>journalText(locale,'openChannel'),notebook:()=>journalText(locale,'notebook'),discover:()=>journalText(locale,'discover'),saveError:()=>journalText(locale,'saveError'),searchNotice:()=>discoveryText(locale,1),sharedSearchLabel:()=>sharedSearchText(locale),
 searchShared:({query,category})=>{publicComposing=false;Object.assign(publicFilters.discover,{query,category});remoteSearch.clear();location.hash='#observations';view('community',false);journalRoute();feedScroll.stop?.();runSharedSearch();$('#journal-discover').focus({preventScroll:true});$('#public-controls').scrollIntoView({block:'start',behavior:'instant'})},
 records:kind=>kind==='catalog'?searchCatalog(catalog,speciesNames,{kingdom:'All',group:'all'}):kind==='public'?allPublicPosts():libraryRecords(),
 describe:(kind,p)=>kind==='catalog'?{title:name(p),names:[p.commonName,p.englishName,p.scientificName,...Object.values(speciesNames[p.id]||{})],image:p.image,subtitle:p.scientificName,nameNote:nameNote(p)||tr('Scientific name'),search:[p.commonName,p.englishName,p.scientificName,name(p),groupLabel(p.group),...Object.values(speciesNames[p.id]||{})].join(' '),credit:`<a class="library-credit" href="${p.photoSource}" target="_blank" rel="noopener">${escape(photographer(p.attribution))} · ${escape(p.license.toUpperCase())}</a>`}:{title:p.title,image:p.image,subtitle:kind==='public'?(p.anonymous?journalText(locale,'anonymousName'):p.nickname||p.author):(p.location||''),search:[p.title,p.description,p.observedAt,p.location,groupLabel(p.group||p.category),kind==='private'?p.location:p.anonymous?'':(p.nickname||'')+' '+p.author].join(' ')},
 open:(item,button,rows)=>{if(item.kind==='catalog')openDetail(Number(item.id),button,rows.filter(p=>p.kind==='catalog').map(p=>p.record));else if(item.kind==='public')openPublicPhoto(item.record,button,rows.filter(p=>p.kind==='public').map(p=>p.record));else openRecordPhoto(item.id,rows.filter(p=>p.kind==='private').map(p=>p.record))}
});
initJournal({rememberFeed:()=>feedScroll.remember(),finishFeedNavigation:(next,restore,changed)=>feedScroll.finish(next,restore,changed),locale:()=>locale,photoLayout:()=>photoLayout,tr,groupLabel,commentThread,commentBadge,syncCommentCounts,bindComments,revealComments,renderFeed:render,publicPosts:()=>allPublicPosts(),visiblePosts:visiblePublicPosts,syncFollowing,syncNavigation,showCommunity:(scroll=true)=>view('community',scroll)});language(locale);view(applyGuideRoute().view,false);journalRoute();window.dispatchEvent(new Event('nature-app-ready'));$('#reference-retry').onclick=()=>loadReference(true);await loadReference();

function syncFollowing(){const changed=followingFeed.sync(readFollowing()),state=followingFeed.snapshot();if(changed&&state.busy)followingSyncPending=true;if(isFollowing()&&(changed||state.unloaded)&&!state.busy)loadFollowing();else render()}
async function loadFollowing(refresh=false){const pending=refresh?followingFeed.refresh():followingFeed.load();render();await pending;refreshJournal();render();if(followingSyncPending){followingSyncPending=false;if(isFollowing())loadFollowing()}}

function loadPublicPage(){return isFollowing()?loadFollowing():remoteSearch.active?runSharedSearch(true):load(loadError&&retryReset)}

function renderReferenceNotice(){
 const view=document.body.dataset.view,needed=view==='guide'||view==='library'||(view==='community'&&!isMine()&&!isFollowing()&&!isChannel()&&!posts.length&&!remoteSearch.active),panel=$('#reference-status');
 panel.hidden=!needed||(!referenceBusy&&!referenceError);panel.setAttribute('aria-busy',String(referenceBusy));$('#reference-status-title').textContent=tr('Photo guide');$('#reference-status-message').textContent=referenceError?tr('Could not load photos.'):'';$('#reference-status-message').hidden=!referenceError;$('#reference-progress').hidden=!referenceBusy;$('#reference-progress').setAttribute('aria-label',tr('Photo guide'));$('#reference-retry').hidden=!referenceError;$('#reference-retry').disabled=referenceBusy;$('#reference-retry span').textContent=journalText(locale,'retry');
}
async function loadReference(fresh=false){
 if(referenceBusy)return;const restoreFocus=document.activeElement===$('#reference-retry'),originView=document.body.dataset.view;referenceBusy=true;referenceError=false;renderReferenceNotice();
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
 try{
  const options={signal:controller.signal,cache:fresh?'no-cache':'default'},responses=await Promise.all([fetch('./catalog.json?v=journal81',options),fetch('./species-names.json?v=journal81',options)]);
  if(responses.some(response=>!response.ok))throw Error('Reference data unavailable');
  const [nextCatalog,nextNames]=await Promise.all(responses.map(response=>response.json()));
  if(!Array.isArray(nextCatalog)||!nextCatalog.length||!nextNames||typeof nextNames!=='object'||Array.isArray(nextNames))throw Error('Invalid reference data');
  catalog=nextCatalog;speciesNames=nextNames;
 }catch{referenceError=true;controller.abort()}
 finally{
  clearTimeout(timer);referenceBusy=false;const focused=restoreFocus&&document.body.dataset.view===originView&&(document.activeElement===document.body||$('#reference-status').contains(document.activeElement));renderCatalog();hero();renderDiscovery();refreshLibrary();renderReferenceNotice();
  if(!referenceError&&routeFromHash(location.hash).guide)revealGuideGroup(false);
  if(focused){const target=referenceError?$('#reference-retry'):document.body.dataset.view==='guide'?$('#guide-query'):document.body.dataset.view==='library'?$('#library-query'):$('#discover-reference a')||$('#journal-discover');target?.focus({preventScroll:true})}
 }
}
