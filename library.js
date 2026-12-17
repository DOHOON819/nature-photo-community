import{SITE_NAME}from'./site-name.js?v=journal163';
import{highlightSearch,searchExcerpt}from'./search-highlight.js?v=journal151';
import{bindPhotoPreviews}from'./photo-retry.js?v=journal90';
import{searchClearText}from'./search-clear-words.js?v=journal81';
import{discoveryText}from'./discovery-words.js?v=journal81';
import{createLibraryDayFormatter}from'./library-dates.js?v=journal81';
import{groupIcon,groupDefs}from'./taxonomy.js?v=journal81';
import{classifyPost,publicTaxonFilter,filterPublicPosts}from'./public-filter.js?v=journal81';
import{libraryText}from'./library-words.js?v=journal81';
import{libraryKey,librarySelection,readLibrary,writeLibrary}from'./library-store.js?v=journal162';
const $=s=>document.querySelector(s),escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=id=>'<svg class="ui-icon" aria-hidden="true"><use href="#i-'+id+'"/></svg>';
let config,ready,mode='recent',query='',kind='all',category='all',limit=30,queue=Promise.resolve(),toastTimer,libraryComposing=false;
const saved=new Map(),known=new Map(),tabState=new Map();
const t=key=>libraryText(config?.locale()||'ko',key);
const source=kind=>kind==='catalog'?config.tr('Photo guide'):kind==='private'?config.notebook():config.discover();
function register(kind,record){const key=libraryKey(kind,record.id);if(key)known.set(key,{key,kind,id:record.id,record});return key}
export function likeButton(kind,record,id='',describedBy=''){
 const key=register(kind,record),liked=!!saved.get(key)?.likedAt;
 return `<button type="button" ${id?`id="${id}"`:''} class="organism-like" ${describedBy?`aria-describedby="${escape(describedBy)}"`:''} data-like-key="${escape(key)}" aria-pressed="${liked}" aria-label="${escape(t(liked?'unlike':'like'))}" title="${escape(t(liked?'unlike':'like'))}">${icon('heart')}</button>`;
}
function syncHearts(){document.querySelectorAll('[data-like-key]').forEach(b=>{const liked=!!saved.get(b.dataset.likeKey)?.likedAt;b.setAttribute('aria-pressed',String(liked));b.setAttribute('aria-label',t(liked?'unlike':'like'));b.title=t(liked?'unlike':'like')})}
function fail(){clearTimeout(toastTimer);$('#library-message').textContent=config.saveError();toastTimer=setTimeout(()=>$('#library-message').textContent='',8000)}
function mutate(kind,record,like){
 const key=register(kind,record);if(!key)return Promise.resolve();
 queue=queue.catch(()=>{}).then(async()=>{await ready;const before=saved.get(key)||{key,kind,id:record.id,viewedAt:0,likedAt:0};const next={...before,...(kind==='public'?{post:record}:{}),...(like?{likedAt:before.likedAt?0:Date.now()}:{viewedAt:Date.now()})};const stored=await writeLibrary(next);saved.set(key,stored);syncHearts();if(document.body.dataset.view==='library')render()}).catch(fail);
 return queue;
}
export function remember(kind,record){return mutate(kind,record,false)}
export function initLibrary(options){
 config=options;
 ready=readLibrary().then(items=>{items.forEach(p=>saved.set(p.key,p));syncHearts();refreshLibrary()}).catch(fail);
 $('#library').innerHTML=`<header class="library-heading"><div><h1 data-l="library"></h1><span class="eyebrow" data-l="local"></span></div>${icon('archive')}</header><div class="library-tabs" role="group"><button data-library-mode="recent"><span class="library-tab-mark">${icon('clock')}<small data-library-count="recent" aria-hidden="true"></small></span><span data-l="recent"></span></button><button data-library-mode="liked"><span class="library-tab-mark">${icon('heart')}<small data-library-count="liked" aria-hidden="true"></small></span><span data-l="liked"></span></button><button data-library-mode="all">${icon('search')}<span data-l="all"></span></button></div><form id="library-search" role="search"><div class="library-search-field">${icon('search')}<input id="library-query" type="search" maxlength="120" autocomplete="off"><button type="button" id="library-clear" hidden>${icon('close')}</button></div></form><div class="library-search-scope"><p id="library-search-note" class="note"></p><button type="button" id="library-shared-search" hidden>${icon('search')}<span></span>${icon('arrow')}</button></div><div class="library-summary"><h2 id="library-subtitle" class="sr-only"></h2><label class="library-filter"><span id="library-source-label"></span><select id="library-source" form="library-search"></select></label><label class="library-filter"><span id="library-category-label"></span><select id="library-category" form="library-search"></select></label><output id="library-count" aria-live="polite"></output></div><div id="library-grid"></div><div id="library-empty" hidden><span class="library-empty-mark" aria-hidden="true">${icon('book')}</span><p id="library-empty-message" role="status"></p><button type="button" id="library-reset" class="secondary" hidden>${icon('refresh')}<span></span></button></div><div class="load-wrap"><button id="library-more" class="secondary" hidden></button></div>`;
 document.body.insertAdjacentHTML('beforeend','<p id="library-message" role="status" aria-live="polite"></p>');
 document.addEventListener('click',event=>{const heart=event.target.closest('[data-like-key]');if(heart){const item=known.get(heart.dataset.likeKey);if(item)mutate(item.kind,item.record,true)}});
 $('#library').addEventListener('click',event=>{const tab=event.target.closest('[data-library-mode]');if(tab){location.hash=tab.dataset.libraryMode==='all'?'search':'library/'+tab.dataset.libraryMode;return}const taxon=event.target.closest('[data-library-taxon]');if(taxon){category=category===taxon.dataset.libraryTaxon?'all':taxon.dataset.libraryTaxon;limit=30;render();$('#library-category').focus({preventScroll:true});$('.library-summary').scrollIntoView({block:'start',behavior:'instant'});return}const button=event.target.closest('[data-library-open]');if(button){const item=known.get(button.dataset.libraryOpen);if(item)config.open(item,button,selected())}});
 const search=event=>{if(event.isComposing||libraryComposing)return;query=$('#library-query').value;limit=30;render()};$('#library-query').addEventListener('input',search);$('#library-query').addEventListener('compositionstart',()=>{libraryComposing=true;$('#library-shared-search').disabled=true});$('#library-query').addEventListener('compositionend',event=>{libraryComposing=false;search(event)});
 const clearQuery=()=>{libraryComposing=false;query='';$('#library-query').value='';limit=30;render();$('#library-query').focus({preventScroll:true})};
 $('#library-query').addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.isComposing&&!libraryComposing&&$('#library-query').value){event.preventDefault();clearQuery()}});
 $('#library-shared-search').onclick=()=>{if(libraryComposing||mode!=='all'||!['all','public'].includes(kind)||!query.trim())return;config.searchShared({query,category})};
 $('#library-search').onsubmit=event=>{event.preventDefault();if(!libraryComposing)$('#library-query').blur()};$('#library-source').onchange=()=>{kind=$('#library-source').value;limit=30;render()};$('#library-category').onchange=()=>{category=$('#library-category').value;limit=30;render()};$('#library-clear').onclick=clearQuery;$('#library-more').onclick=()=>{limit+=30;render()};
 $('#library-reset').onclick=()=>{libraryComposing=false;query='';kind='all';category='all';limit=30;$('#library-query').value='';render();$('#library-query').focus({preventScroll:true});$('#library-search').scrollIntoView({block:'start',behavior:'instant'})};
 refreshLibrary();
}
function items(){
 const pool=new Map();
 for(const row of saved.values())if(row.kind==='public'){const key=register('public',row.post);pool.set(key,known.get(key))}
 for(const type of ['catalog','public','private'])for(const record of config.records(type)){const key=register(type,record);pool.set(key,known.get(key))}
 return [...pool.values()].map(item=>({...item,...saved.get(item.key),...config.describe(item.kind,item.record)}));
}
function selected(){return librarySelection(items(),{mode,query,kind,category})}
export function showLibrary(next='recent'){
 if(mode!==next){
  libraryComposing=false;
  tabState.set(mode,{query,kind,category,limit});mode=next;
  const restored=tabState.get(mode)||{query:'',kind:'all',category:'all',limit:30};
  ({query,kind,category,limit}=restored);$('#library-query').value=query;
 }
 refreshLibrary();
}
export function refreshLibrary(){if(!config)return;document.querySelectorAll('[data-l]').forEach(e=>e.textContent=t(e.dataset.l));$('#global-search').setAttribute('aria-label',t('search'));$('#global-search').title=t('search');syncHearts();if(document.body.dataset.view==='library')render()}
function render(){
 if(!config)return;const active=document.activeElement?.closest('#library')?document.activeElement:null,activeKey=active?.dataset.libraryOpen,activeLike=active?.dataset.likeKey,activeLikeIndex=activeLike?[...document.querySelectorAll('#library-grid [data-like-key]')].indexOf(active):-1;const all=items(),rows=librarySelection(all,{mode,query,kind,category}),number=n=>new Intl.NumberFormat(config.locale()).format(n);
 const heading=$('.library-heading h1');heading.dataset.l=mode==='all'?'all':'library';heading.textContent=t(heading.dataset.l);document.title=SITE_NAME+' · '+heading.textContent;$('#library').dataset.libraryView=mode;$('.library-heading [data-l=local]').hidden=mode==='all';$('.library-heading>.ui-icon use').setAttribute('href',mode==='all'?'#i-search':'#i-archive');$('#library-query').placeholder=t('search');$('#library-query').setAttribute('aria-label',t('search'));$('#library-clear').hidden=!query;$('#library-clear').setAttribute('aria-label',searchClearText(config.locale()));$('#library-clear').title=searchClearText(config.locale());
 $('#library-source').innerHTML=['all','catalog','public','private'].map(type=>`<option value="${type}">${escape(type==='all'?config.tr('All'):source(type))}</option>`).join('');$('#library-source').value=kind;$('#library-source').dataset.filtered=String(kind!=='all');$('#library-source').setAttribute('aria-label',config.tr('Photo'));$('#library-source-label').innerHTML=icon('photos')+escape(config.tr('Photo'));$('#library-category-label').innerHTML=icon('leaf')+escape(config.tr('Category'));
 const scoped=librarySelection(all,{mode,query,kind}).map(p=>p.record),option=(id,label)=>`<option value="${id}">${escape(label)} · ${number(filterPublicPosts(scoped,{category:id}).length)}</option>`;
 $('#library-category').innerHTML=option('all',config.tr('All'))+['Plants','Animals','Fungi'].map(kingdom=>`<optgroup label="${escape(config.tr(kingdom))}">${option(kingdom,config.tr(kingdom))}${groupDefs.filter(([,k])=>k===kingdom&&kingdom!=='Fungi').map(([id,,label])=>option(id,config.tr(label))).join('')}</optgroup>`).join('')+option('Other',config.tr('Other'));$('#library-category').value=category;$('#library-category').dataset.filtered=String(category!=='all');$('#library-category').setAttribute('aria-label',config.tr('Category'));
 const totals={recent:all.filter(p=>p.viewedAt).length,liked:all.filter(p=>p.likedAt).length};document.querySelectorAll('[data-library-mode]').forEach(b=>{const key=b.dataset.libraryMode;b.setAttribute('aria-pressed',String(key===mode));b.setAttribute('aria-label',t(key)+(key==='all'?'':' · '+number(totals[key])));const badge=b.querySelector('[data-library-count]');if(badge)badge.textContent=number(totals[key])});
 const pendingReference=mode==='all'&&['all','catalog'].includes(kind)&&config.referencePending?.();
 $('.library-search-scope').hidden=mode!=='all';const sharedSearch=$('#library-shared-search');sharedSearch.hidden=mode!=='all'||!['all','public'].includes(kind)||!query.trim();sharedSearch.disabled=libraryComposing;sharedSearch.querySelector('span').textContent=config.sharedSearchLabel();
 $('#library-search-note').textContent=mode==='all'?config.searchNotice():'';$('#library-subtitle').textContent=t(mode);$('#library-count').textContent=pendingReference&&!rows.length?'—':number(rows.length);$('#library-count').setAttribute('aria-label',t(mode)+' · '+$('#library-count').textContent);$('#library-empty').hidden=!!rows.length||pendingReference;$('#library-empty-message').textContent=rows.length?'':config.tr('No results');$('#library-reset').hidden=!!rows.length||(!query&&kind==='all'&&category==='all');$('#library-reset span').textContent=discoveryText(config.locale(),2);$('#library-more').hidden=rows.length<=limit;$('#library-more').textContent=config.tr('Load more');
 const formatDay=mode==='all'?null:createLibraryDayFormatter(config.locale());let previousDay='';$('#library-grid').dataset.timeline=String(mode!=='all');
 $('#library-grid').innerHTML=rows.slice(0,limit).map(p=>{
  const day=formatDay?.(mode==='liked'?p.likedAt:p.viewedAt),divider=day&&day.key!==previousDay?`<h3 class="library-date">${icon('book')}<time datetime="${day.key}">${escape(day.label)}</time></h3>`:'';previousDay=day?.key||'';
  const taxon=classifyPost(p.record),group=taxon.group||taxon.kingdom,author=p.kind==='public'?(p.record.anonymous?`<span class="library-author anonymous">${escape(p.subtitle)}</span>`:`<a class="library-author" href="#channel/${encodeURIComponent(p.record.author)}" data-library-author="${p.id}" aria-label="${escape(p.subtitle+' · '+config.openChannel())}"><span dir="auto">${highlightSearch(p.subtitle,query)}</span> ${icon('arrow')}</a>`):'';
  const excerpt=p.kind==='catalog'?'':searchExcerpt(p.record.description,query)||(p.kind==='public'?searchExcerpt(p.record.location,query):''),excerptId='library-excerpt-'+p.key;
  const scientific=p.kind==='catalog'&&p.title===p.subtitle,subtitle=p.kind==='catalog'?(scientific?p.nameNote:p.subtitle):p.kind==='private'?p.subtitle:'';
  return `${divider}<article class="library-card" data-library-day="${day?.key||''}" data-library-kingdom="${escape(taxon.kingdom)}"><div class="library-card-top"><button type="button" class="library-taxon" data-library-taxon="${escape(publicTaxonFilter(p.record))}" aria-pressed="${category===publicTaxonFilter(p.record)}" aria-label="${escape(config.tr('Category')+' · '+config.groupLabel(group))}">${icon(groupIcon(group))}<span>${escape(config.groupLabel(group))}</span></button>${likeButton(p.kind,p.record)}</div><button class="library-photo" data-library-open="${escape(p.key)}" ${excerpt?`aria-describedby="${escape(excerptId)}"`:""} aria-label="${escape(p.title+(subtitle?' · '+subtitle:''))}"><span class="photo-preview-frame"><img src="${escape(p.image)}" alt="" loading="lazy"></span><strong${scientific?' class="library-scientific-name" lang="la" dir="ltr"':' dir="auto"'}>${highlightSearch(p.title,query)}</strong>${subtitle?`<small${p.kind==='catalog'?(scientific?' class="library-name-note"':' lang="la" dir="ltr"'):''}>${highlightSearch(subtitle,query)}</small>`:''}${excerpt?`<span class="library-excerpt" id="${escape(excerptId)}" dir="auto">${excerpt}</span>`:''}</button><div class="library-origin"><span>${icon(p.kind==='public'?'photos':p.kind==='private'?'book':'grid')}<small>${escape(source(p.kind))}</small></span>${author}</div>${p.credit||''}</article>`;
 }).join('');
 bindPhotoPreviews($('#library-grid'),{message:config.tr('Could not load photos.'),selector:'[data-library-open]'});
 if(activeKey||activeLike){
  let target=[...document.querySelectorAll('#library [data-library-open],#library [data-like-key]')].find(e=>activeKey?e.dataset.libraryOpen===activeKey:e.dataset.likeKey===activeLike);
  if(!target&&mode==='liked'&&activeLikeIndex>=0){const hearts=[...document.querySelectorAll('#library-grid [data-like-key]')];target=hearts[Math.min(activeLikeIndex,hearts.length-1)]}
  (target||$('#library-query')).focus({preventScroll:true});
 }
}
function revealLibraryKey(key){
 const index=selected().findIndex(p=>p.key===key);if(index<0)return null;
 if(index>=limit){limit=Math.ceil((index+1)/30)*30;render()}
 return [...document.querySelectorAll('[data-library-open]')].find(b=>b.dataset.libraryOpen===key);
}
export function focusLibrary(kind,id){if(document.body.dataset.view!=='library')return;(revealLibraryKey(libraryKey(kind,id))||$('#library-query')).focus()}
export function captureLibraryOrigin(kind,id){
 const key=libraryKey(kind,id),button=revealLibraryKey(key),top=button?.closest('article').getBoundingClientRect().top;
 return{libraryHash:location.hash,libraryKey:key,offset:top==null?0:Math.max(90,Math.min(top,innerHeight-220)),scroll:scrollY};
}
export function restoreLibraryOrigin(mark){
 const controller=new AbortController(),stop=()=>controller.abort();
 for(const type of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(type,stop,{once:true,capture:true,passive:true,signal:controller.signal});
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(controller.signal.aborted)return;
  if(document.body.dataset.view==='library'&&location.hash===mark.libraryHash){
   const button=revealLibraryKey(mark.libraryKey);(button||$('#library-query')).focus({preventScroll:true});
   scrollTo({top:button?scrollY+button.closest('article').getBoundingClientRect().top-mark.offset:mark.scroll,behavior:'instant'});
  }
  stop();
 }));
}
