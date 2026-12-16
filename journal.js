import{routeFromHash,hashForMode}from'./journal-route.js?v=journal4';
import{readProfile,saveProfile,cleanNickname,readFollowing,toggleFollowing,validLogin}from'./identity.js?v=journal4';
import{entries,saveEntry,preparePhoto,restoreEntries}from'./journal-store.js?v=journal4';
import{journalText}from'./journal-words.js?v=journal4';
import{newPostUrl,parsePost,getPage}from'./github.js?v=journal4';
const $=s=>document.querySelector(s),html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categoryFor={flowering:'Plants',conifers:'Plants',ferns:'Plants',mosses:'Plants',mammals:'Mammals',reptiles:'Reptiles',birds:'Birds',amphibians:'Amphibians',fish:'Fish',insects:'Insects',arachnids:'Other',molluscs:'Other',fungi:'Fungi'};
let config,profile=readProfile(),records=[],spread=0,mode='mine',filter='all',editing=null,channel=null,channelPosts=[],channelPage=1,channelMore=false,channelBusy=false,channelEpoch=0,channelReturn='mine',viewedRecord=null;
const photos=new Map();
let previewEpoch=0;
const text=key=>journalText(config.locale(),key),owner=()=>profile.anonymous?text('anonymousName'):profile.nickname||text('untitled');
function photo(entry){if(!photos.has(entry.id))photos.set(entry.id,URL.createObjectURL(entry.photo));return photos.get(entry.id)}
function status(message){$('#journal-status').textContent=message}
function persistProfile(next){try{saveProfile(next);profile=next;return true}catch{status(text('saveError'));return false}}
function displayDate(date){if(!date)return'';try{return new Intl.DateTimeFormat(config.locale(),{dateStyle:'long'}).format(new Date(date.length===10?date+'T12:00:00':date))}catch{return date}}
export function publicName(post){return post.anonymous?text('anonymousName'):post.nickname||post.author}
export function authorLink(post){return post.anonymous?`<span class="observer-anonymous">${html(text('anonymousName'))}</span>`:`<a class="observer-link" href="#channel/${encodeURIComponent(post.author)}"><span class="observer-avatar" aria-hidden="true">${html(Array.from(publicName(post))[0]||'')}</span><span>${html(publicName(post))}<small>${html(text('openChannel'))}</small></span></a>`}
export function emptyFeedText(hasMore){return mode==='following'?(hasMore?text('noMatching'):text('noPosts')):text('noPosts')}
export function initJournal(options){
 config=options;
 $('#community').insertAdjacentHTML('afterbegin',`<div class="journal-toolbar"><div><span class="eyebrow" data-j="volume"></span><h1 data-j="notebook"></h1></div><button class="profile-pill" id="profile-open"></button></div><div class="journal-tabs" role="tablist"><button id="journal-mine" role="tab" data-mode="mine" data-j="mine"></button><button id="journal-discover" role="tab" data-mode="discover" data-j="discover"></button><button id="journal-following" role="tab" data-mode="following" data-j="following"></button></div><div id="journal-status" role="status" aria-live="polite"></div><div id="following-shelf"></div><div id="channel-head" hidden></div><section id="notebook-content"></section>`);
 $('#community > .section-top').remove();$('#community > .community-note').remove();
 document.body.insertAdjacentHTML('beforeend',`<dialog id="profile-dialog" aria-labelledby="profile-heading"><form id="profile-form"><div class="dialoghead"><h2 id="profile-heading" data-j="profile"></h2><button type="button" id="profile-close" class="icon-close" aria-label="Close">×</button></div><label for="profile-nickname" data-j="nickname"></label><input id="profile-nickname" maxlength="30" autocomplete="nickname"><label class="check-row"><input type="checkbox" id="profile-anonymous"><span data-j="anonymous"></span></label><p class="note" data-j="remember"></p><p class="note privacy-note" data-j="privacy"></p><p id="profile-error" role="status"></p><button class="primary" data-j="save"></button></form></dialog>`);
 $('#upload .upload-notes').innerHTML='<p class="note" data-j="privateNotice"></p>';
 $('#upload .upload-notes').insertAdjacentHTML('afterend',`<div class="upload-identity"><label for="upload-nickname" data-j="nickname"></label><input id="upload-nickname" maxlength="30" autocomplete="nickname"><label class="check-row"><input id="upload-anonymous" type="checkbox"><span data-j="anonymous"></span></label></div><label for="record-photo" class="photo-picker"><svg class="ui-icon" aria-hidden="true"><use href="#i-camera"/></svg><strong data-j="choosePhoto"></strong><span data-j="photoHint"></span><img id="record-preview" hidden alt=""></label><input id="record-photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required><div class="record-fields"><div><label for="record-date" data-j="date"></label><input id="record-date" type="date" required></div><div><label for="record-location" data-j="location"></label><input id="record-location" maxlength="100"></div></div>`);
 $('#upload .form-submit').innerHTML='<span data-j="savePrivate"></span>';$('#upload').insertAdjacentHTML('beforeend','<p id="record-error" role="status"></p>');
 arrangeRecordEditor();
 $('#profile-form').insertAdjacentHTML('beforeend','<div class="restore-area"><label for="journal-restore" data-j="import"></label><input id="journal-restore" type="file" accept="application/json,.json"><p class="note" data-j="backupNote"></p></div>');$('#journal-restore').onchange=restore;
 $('#profile-open').onclick=openProfile;$('#profile-close').onclick=()=>$('#profile-dialog').close();
 $('#profile-form').onsubmit=e=>{e.preventDefault();const next={...profile,nickname:cleanNickname($('#profile-nickname').value),anonymous:$('#profile-anonymous').checked};if(!next.anonymous&&!next.nickname){$('#profile-error').textContent=text('selectNickname');return}if(persistProfile(next)){$('#profile-dialog').close();refreshJournal();status(text('saved'))}};
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>navigateMode(b.dataset.mode));
 $('#upload').onsubmit=saveObservation;
 $('#record-photo').onchange=updateRecordPreview;
 $('#dialog').addEventListener('close',clearRecordPreview);
 document.addEventListener('click',event=>{const publicPhoto=event.target.closest('[data-public-photo]');if(publicPhoto){const post=[...channelPosts,...config.publicPosts()].find(p=>p.id===Number(publicPhoto.dataset.publicPhoto));if(post)openPublicPhoto(post)}const target=event.target.closest('[data-open-upload],#open');if(target)openRecord();const visit=event.target.closest('a[href^="#channel/"]');if(visit){event.preventDefault();location.hash=visit.getAttribute('href')}});
 matchMedia('(max-width:600px)').addEventListener('change',()=>{spread=0;renderBook()});refreshJournal();loadRecords();
}
export function refreshJournal(){
 if(!config)return;if(document.body.dataset.view==='community')document.title=text('notebook');document.querySelectorAll('[data-j]').forEach(e=>e.textContent=text(e.dataset.j));
 document.querySelectorAll('[data-t="Shared photos"]').forEach(e=>e.textContent=text('notebook'));
 $('#profile-open').innerHTML=`<span class="observer-avatar" aria-hidden="true">${profile.nickname||profile.anonymous?html(Array.from(owner())[0]||''):'<svg class="ui-icon" aria-hidden="true"><use href="#i-leaf"/></svg>'}</span><span>${html(profile.nickname||profile.anonymous?owner():text('profile'))}</span><span class="profile-gear" aria-hidden="true">⚙</span>`;$('#profile-open').setAttribute('aria-label',text('profile'));$('.journal-tabs').setAttribute('aria-label',text('notebook'));
 $('#upload-heading').textContent=text(editing?'edit':'add');$('#profile-close').setAttribute('aria-label',config.tr('Close'));
 $('#record-location').placeholder=text('locationHint');$('#record-photo').setAttribute('aria-label',text('choosePhoto'));
 document.querySelectorAll('[data-mode]').forEach(b=>{b.setAttribute('aria-selected',b.dataset.mode===mode);b.classList.toggle('selected',b.dataset.mode===mode)});
 renderBook();renderFollowing();if(channel)renderChannel();if(viewedRecord)renderRecordPhoto();
}
function openProfile(){$('#profile-nickname').value=profile.nickname;$('#profile-anonymous').checked=profile.anonymous;$('#profile-error').textContent='';$('#profile-dialog').showModal()}
function openRecord(entry=null){
 clearRecordPreview();
 editing=entry;$('#upload').reset();$('#upload-nickname').value=profile.nickname;$('#upload-anonymous').checked=profile.anonymous;$('#record-date').value=entry?.observedAt||new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);$('#record-location').value=entry?.location||'';$('#title').value=entry?.title||'';$('#description').value=entry?.description||'';$('#category').value=entry?.group||'insects';$('#record-photo').required=!entry;$('#record-preview').hidden=!entry;if(entry)$('#record-preview').src=photo(entry);$('#record-error').textContent='';$('#upload-heading').textContent=text(entry?'edit':'add');if(!$('#dialog').open)$('#dialog').showModal();
}
function arrangeRecordEditor(){
 const form=$('#upload'),body=document.createElement('div'),visual=document.createElement('div'),fields=document.createElement('div'),footer=document.createElement('div');
 body.className='record-editor-body';visual.className='record-editor-photo';fields.className='record-editor-details';footer.className='record-editor-footer';
 visual.innerHTML='<div class="record-editor-kicker"><svg class="ui-icon" aria-hidden="true"><use href="#i-leaf"/></svg><span data-j="volume"></span></div>';
 visual.append($('.photo-picker'),$('#record-photo'));visual.append($('#upload .upload-notes'));
 for(const id of ['title','category'])fields.append(form.querySelector(`label[for="${id}"]`),$('#'+id));
 fields.append($('.record-fields'),form.querySelector('label[for="description"]'),$('#description'),$('.upload-identity'));
 footer.append($('#record-error'),$('.form-submit'));body.append(visual,fields);form.append(body,footer);
 $('.photo-picker').insertAdjacentHTML('afterbegin','<span class="photo-corner photo-corner-start" aria-hidden="true"></span><span class="photo-corner photo-corner-end" aria-hidden="true"></span>');
 $('#record-photo').setAttribute('aria-label',text('choosePhoto'));$('#record-photo').setAttribute('aria-describedby','record-photo-hint');$('.photo-picker span[data-j="photoHint"]').id='record-photo-hint';
}
function clearRecordPreview(){
 previewEpoch++;const preview=$('#record-preview');if(preview.dataset.url){URL.revokeObjectURL(preview.dataset.url);delete preview.dataset.url}preview.hidden=true;preview.removeAttribute('src');
}
async function updateRecordPreview(){
 clearRecordPreview();const epoch=previewEpoch,preview=$('#record-preview'),file=$('#record-photo').files[0];$('#record-error').textContent='';
 if(!file){if(editing){preview.src=photo(editing);preview.hidden=false}return}
 try{const blob=await preparePhoto(file);if(epoch!==previewEpoch)return;preview.dataset.url=URL.createObjectURL(blob);preview.src=preview.dataset.url;preview.hidden=false}catch{if(epoch===previewEpoch)$('#record-error').textContent=text('photoError')}
}
async function saveObservation(event){
 event.preventDefault();const form=event.currentTarget,submit=form.querySelector('.form-submit');if(submit.disabled)return;
 const next={...profile,nickname:cleanNickname($('#upload-nickname').value),anonymous:$('#upload-anonymous').checked};if(!next.anonymous&&!next.nickname){$('#record-error').textContent=text('selectNickname');return}
 submit.disabled=true;try{const file=$('#record-photo').files[0];let blob=editing?.photo;try{if(file)blob=await preparePhoto(file);if(!blob)throw Error()}catch{$('#record-error').textContent=text('photoError');return}
 const record={id:editing?.id||crypto.randomUUID(),createdAt:editing?.createdAt||new Date().toISOString(),title:form.elements.title.value.trim(),description:form.elements.description.value.trim(),group:form.elements.category.value,observedAt:$('#record-date').value,location:$('#record-location').value.trim(),photo:blob};
 await saveEntry(record);if(photos.has(record.id)){URL.revokeObjectURL(photos.get(record.id));photos.delete(record.id)}persistProfile(next);refreshJournal();editing=null;$('#dialog').close();filter='all';await loadRecords();spread=Math.floor(Math.max(0,records.findIndex(p=>p.id===record.id))/(matchMedia('(max-width:600px)').matches?1:2));renderBook();navigateMode('mine');config.showCommunity();status(text('recordSaved'));
 }catch{$('#record-error').textContent=text('saveError')}finally{submit.disabled=false}
}
async function loadRecords(){try{records=await entries();renderBook()}catch{status(text('loadError'))}}
function renderBook(){
 if(!config)return;const selected=filter==='all'?records:records.filter(p=>p.group===filter),count=selected.length,pageSize=matchMedia('(max-width:600px)').matches?1:2,pages=Math.max(1,Math.ceil(count/pageSize));spread=Math.min(spread,pages-1);
 const filters=[...new Set(records.map(p=>p.group))],previousIndexScroll=$('#record-index')?.scrollLeft||0;
 const recordIndex=count>1?`<nav id="record-index" class="record-index" aria-label="${html(text('record'))}">${selected.map((p,i)=>`<button class="record-index-item" data-book-index="${i}" aria-pressed="${Math.floor(i/pageSize)===spread}" aria-label="${i+1}. ${html(p.title)}"><span class="index-photo"><img src="${photo(p)}" alt="" loading="lazy"></span><span class="index-number">${String(i+1).padStart(2,'0')}</span><span class="index-caption">${html(p.title)}</span></button>`).join('')}</nav>`:'';
 $('#notebook-content').innerHTML=`<div class="book-layout"><aside class="book-index"><div class="book-seal"><svg class="ui-icon" aria-hidden="true"><use href="#i-leaf"/></svg></div><span class="eyebrow">${html(text('volume'))}</span><h2>${html(owner())}</h2><p>${records.length} ${html(text('pages'))}</p><nav class="book-filters"><button data-filter="all" aria-pressed="${filter==='all'}">${html(text('all'))}<span>${records.length}</span></button>${filters.map(g=>`<button data-filter="${g}" aria-pressed="${filter===g}">${html(config.groupLabel(g))}<span>${records.filter(p=>p.group===g).length}</span></button>`).join('')}</nav><button class="book-add" data-open-upload>＋ ${html(text('add'))}</button><p class="storage-note">${html(text('privateNotice'))}</p>${records.length?`<button class="text-button" id="backup-journal">↓ ${html(text('export'))}</button>`:''}</aside><div class="bound-book"><div class="book-ribbon" aria-hidden="true"></div><div class="book-running-title"><span>${html(text('notebook'))}</span><span>${html(text('local'))}</span></div><div class="book-spread">${count?selected.slice(spread*pageSize,spread*pageSize+pageSize).map((p,i)=>recordPage(p,spread*pageSize+i+1)).join('')+(pageSize===2&&count%2&&spread===pages-1?emptyPage(false):''):emptyPage(true)+emptyPage(false)}</div><div class="book-pagination"><button id="book-prev" ${spread===0?'disabled':''} aria-label="${html(text('previous'))}">←</button><div class="book-page-position"><span>${spread+1} / ${pages}</span>${count>1?`<select id="record-jump" aria-label="${html(text('record'))}">${selected.map((p,i)=>`<option value="${i}" ${i===spread*pageSize?'selected':''}>${String(i+1).padStart(2,'0')} · ${html(p.title)}</option>`).join('')}</select>`:''}</div><button id="book-next" ${spread===pages-1?'disabled':''} aria-label="${html(text('next'))}">→</button></div>${recordIndex}</div></div>`;
 $('#book-prev').onclick=()=>{spread--;renderBook()};$('#book-next').onclick=()=>{spread++;renderBook()};document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;spread=0;renderBook()});
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openRecord(records.find(p=>p.id===b.dataset.edit)));
 document.querySelectorAll('[data-publish]').forEach(b=>b.onclick=()=>publish(records.find(p=>p.id===b.dataset.publish)));
 document.querySelectorAll('[data-download]').forEach(b=>b.onclick=()=>download(photo(records.find(p=>p.id===b.dataset.download)),b.dataset.download+'.jpg'));
 document.querySelectorAll('[data-record-photo]').forEach(b=>b.onclick=()=>openRecordPhoto(b.dataset.recordPhoto));
 if($('#record-index'))$('#record-index').scrollLeft=previousIndexScroll;
 const jumpTo=(index,selector)=>{if(!selected[index])return;spread=Math.floor(index/pageSize);renderBook();$(selector)?.focus({preventScroll:true})};
 document.querySelectorAll('[data-book-index]').forEach(b=>b.onclick=()=>jumpTo(Number(b.dataset.bookIndex),'[data-book-index="'+b.dataset.bookIndex+'"]'));
 if($('#record-jump'))$('#record-jump').onchange=e=>jumpTo(Number(e.target.value),'#record-jump');
 if($('#backup-journal'))$('#backup-journal').onclick=backup;
}
function emptyPage(first){return first?`<div class="book-page blank-page"><div class="engraved-leaf" aria-hidden="true"><svg viewBox="0 0 160 220"><path d="M72 205Q67 115 101 20M80 157Q16 159 26 111Q71 107 80 157ZM82 135Q141 136 143 80Q98 86 82 135ZM87 106Q39 103 45 64Q84 66 87 106ZM95 75Q135 69 128 36Q101 41 95 75ZM101 42Q75 33 89 10Q109 20 101 42"/></svg></div><span class="folio">01</span><h2>${html(text('empty'))}</h2><p>${html(text('emptyHint'))}</p><button class="primary" data-open-upload>＋ ${html(text('add'))}</button></div>`:`<div class="book-page blank-page companion-page"><span class="page-ornament" aria-hidden="true">✧</span><p>${html(text('fieldNotes'))}</p><div class="notebook-lines" aria-hidden="true"></div><span class="folio">${String(spread*2+2).padStart(2,'0')}</span></div>`}
function recordPage(p,index){return`<article class="book-page"><div class="page-meta"><span>${html(config.groupLabel(p.group))}</span><span>${String(index).padStart(2,'0')}</span></div><button class="mounted-photo" data-record-photo="${p.id}" aria-label="${html(config.tr('Photo'))}: ${html(p.title)}"><img src="${photo(p)}" alt="${html(p.title)}"><span class="photo-corner a" aria-hidden="true"></span><span class="photo-corner b" aria-hidden="true"></span><span class="photo-zoom-mark" aria-hidden="true"><svg class="ui-icon"><use href="#i-search"/></svg></span></button><p class="observation-date">${html(displayDate(p.observedAt))}</p><h2>${html(p.title)}</h2>${p.location?`<p class="observation-location">⌖ ${html(p.location)}</p>`:''}<p class="handwritten-note">${html(p.description)}</p><div class="page-actions"><button class="text-button" data-edit="${p.id}">${html(text('edit'))}</button><button class="text-button" data-download="${p.id}">${html(text('download'))}</button><button class="publish-button" data-publish="${p.id}">${html(text('publish'))} ↗</button></div><span class="folio">${String(index).padStart(2,'0')}</span></article>`}
function publish(entry){
 if(!profile.nickname&&!profile.anonymous){openProfile();return}
 let dialog=$('#publish-dialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='publish-dialog';dialog.setAttribute('aria-labelledby','publish-title');document.body.append(dialog)}
 const description=[entry.description,entry.observedAt,entry.location].filter(Boolean).join('\n');
 const url=newPostUrl({title:entry.title,category:categoryFor[entry.group],group:entry.group,description,instruction:text('publishHint'),profile,entryId:entry.id});
 dialog.innerHTML=`<div class="dialoghead"><h2 id="publish-title">${html(text('publish'))}</h2><button id="publish-close" class="icon-close" aria-label="${html(config.tr('Close'))}">×</button></div><div class="publish-preview"><img src="${photo(entry)}" alt="${html(entry.title)}"><div><h3>${html(entry.title)}</h3><p>${html(owner())}</p></div></div><p class="note">${html(text('publishHint'))}</p><p class="note privacy-note">${html(text('privacy'))}</p><div class="publish-steps"><button id="publish-download" class="secondary">1. ${html(text('download'))}</button><a class="primary" href="${html(url)}" target="_blank" rel="noopener">2. ${html(config.tr('Continue on GitHub'))} ↗</a></div>`;
 $('#publish-close').onclick=()=>dialog.close();$('#publish-download').onclick=()=>download(photo(entry),entry.id+'.jpg');dialog.showModal();
}
function download(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.click()}
async function backup(){try{const payload=[];for(const record of records){const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(record.photo)});payload.push({...record,photo:data})}const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,profile,following:readFollowing(),entries:payload})],{type:'application/json'}));download(url,'nature-journal-'+new Date().toISOString().slice(0,10)+'.json');setTimeout(()=>URL.revokeObjectURL(url),1000)}catch{status(text('saveError'))}}
function setMode(next){mode=next;document.body.dataset.journal=mode;channel=null;channelEpoch++;$('#channel-head').hidden=true;$('#notebook-content').hidden=mode!=='mine';$('#feed').hidden=mode==='mine';$('#more-posts').hidden=mode==='mine';$('#following-shelf').hidden=mode!=='following';document.querySelectorAll('[data-mode]').forEach(b=>{b.setAttribute('aria-selected',b.dataset.mode===mode);b.classList.toggle('selected',b.dataset.mode===mode)});status('');renderFollowing();if(mode==='following')config.syncFollowing();config.renderFeed();}
function renderFollowing(){
 const list=readFollowing(),known=config.publicPosts();
 $('#following-shelf').innerHTML=list.length?`<div class="following-heading"><span>${html(text('following'))}</span><span>${list.length}</span></div><div class="channel-shelf">${list.map(login=>{const post=known.find(p=>p.author.toLowerCase()===login&&!p.anonymous),name=post?.nickname||login;return`<a href="#channel/${login}" class="channel-chip"><span class="subscription-cover">${post?`<img src="${html(post.image)}" alt="" loading="lazy">`:'<svg class="ui-icon" aria-hidden="true"><use href="#i-leaf"/></svg>'}<span class="subscription-seal" aria-hidden="true">${html(Array.from(name)[0]||'')}</span></span><strong>${html(name)}</strong><small>@${html(login)}</small></a>`}).join('')}</div>`:`<div class="following-empty"><span class="empty-following-mark" aria-hidden="true"><svg class="ui-icon"><use href="#i-photos"/></svg></span><h3>${html(text('noFollowing'))}</h3><p>${html(text('followingHint'))}</p><button class="secondary" id="find-observers">${html(text('discover'))} →</button></div>`;
 if($('#find-observers'))$('#find-observers').onclick=()=>navigateMode('discover');$('#following-shelf').hidden=mode!=='following'||!!channel;
}
function navigateMode(next){setMode(next);const hash=hashForMode(next);if(location.hash!==hash)location.hash=hash}
export function journalRoute(){if(!config)return;const route=routeFromHash(location.hash);if(route.channel){config.showCommunity(false);if(channel!==route.channel)openChannel(route.channel)}else setMode(route.mode)}
export function isMine(){return mode==='mine'&&!channel}
export function isChannel(){return !!channel}
export function isFollowing(){return mode==='following'&&!channel}
async function openChannel(login){if(!channel)channelReturn=mode;channel=login;channelEpoch++;channelPosts=[];channelPage=1;channelMore=false;channelBusy=false;$('#notebook-content').hidden=true;$('#following-shelf').hidden=true;$('#feed').hidden=true;$('#more-posts').hidden=true;$('#channel-head').hidden=false;renderChannel();await loadChannel()}
function renderChannel(){const alias=channelPosts.find(p=>p.nickname)?.nickname||channel,following=readFollowing().includes(channel.toLowerCase());$('#channel-head').innerHTML=`<button class="text-button channel-back" id="channel-back">← ${html(text('back'))}</button><header class="channel-cover"><div class="channel-emblem">${html(Array.from(alias)[0]||'')}</div><div><span class="eyebrow">${html(text('channel'))}</span><h2>${html(alias)}</h2><p>@${html(channel)} · ${html(text('public'))}</p></div><button id="channel-follow" class="${following?'secondary':'primary'}" aria-pressed="${following}">${html(text(following?'subscribed':'subscribe'))}</button></header><div class="channel-record-heading"><span>${html(text('record'))}</span><span>${String(channelPosts.length).padStart(2,'0')}${channelMore?'+':''}</span></div><div class="channel-grid">${channelPosts.map((p,i)=>`<article class="channel-entry"><div class="channel-entry-top"><span>${html(config.groupLabel(p.group||p.category))}</span><span>${String(i+1).padStart(2,'0')}</span></div><button class="public-photo" data-public-photo="${p.id}" aria-label="${html(config.tr('Photo'))}: ${html(p.title)}"><img src="${html(p.image)}" loading="lazy" alt="${html(p.title)}"><span class="photo-zoom-mark" aria-hidden="true"><svg class="ui-icon"><use href="#i-search"/></svg></span></button><div class="channel-entry-notes"><h3>${html(p.title)}</h3><p>${html(p.description)}</p><a href="${p.url}" target="_blank" rel="noopener">${html(config.tr('Show comments'))} ↗</a></div></article>`).join('')}</div><p id="channel-state" role="status">${!channelPosts.length&&!channelBusy?html(text('noPosts')):''}</p><button class="secondary" id="channel-more" ${!channelMore?'hidden':''}>${html(text('more'))}</button>`;
 $('#channel-back').onclick=()=>navigateMode(channelReturn);$('#channel-follow').onclick=()=>{try{toggleFollowing(channel);config.syncFollowing();renderChannel();renderFollowing()}catch{status(text('saveError'))}};$('#channel-more').onclick=()=>loadChannel();
}
async function loadChannel(){if(channelBusy||!channel)return;const login=channel,epoch=channelEpoch;channelBusy=true;$('#channel-state').innerHTML='<progress></progress>';$('#channel-more').disabled=true;try{const result=await getPage('/issues?state=open&sort=created&direction=desc&creator='+encodeURIComponent(login),channelPage);if(epoch!==channelEpoch)return;channelPosts.push(...result.items.map(parsePost).filter(p=>p&&!p.anonymous&&!channelPosts.some(x=>x.id===p.id)));channelMore=result.more;channelPage++;channelBusy=false;renderChannel()}catch{if(epoch===channelEpoch){$('#channel-state').textContent=text('loadError');$('#channel-more').hidden=false;$('#channel-more').textContent=text('retry')}}finally{if(epoch===channelEpoch){channelBusy=false;$('#channel-more').disabled=false}}}

async function restore(){
 const file=$('#journal-restore').files[0];if(!file)return;
 try{
  if(file.size>100*1024*1024)throw Error('size');
  const data=JSON.parse(await file.text());if(data.version!==1||!Array.isArray(data.entries)||data.entries.length>1000)throw Error('format');
  const restored=[];
  for(const item of data.entries){
   if(!/^[a-z\d-]{16,50}$/i.test(item.id)||!categoryFor[item.group]||typeof item.photo!=='string'||!item.photo.startsWith('data:image/jpeg;base64,')||item.photo.length>30*1024*1024)throw Error('record');
   const bytes=Uint8Array.from(atob(item.photo.slice(23)),c=>c.charCodeAt(0)),photo=await preparePhoto(new File([bytes],'restored.jpg',{type:'image/jpeg'}));
   const createdAt=Number.isFinite(Date.parse(item.createdAt))?new Date(item.createdAt).toISOString():new Date().toISOString();
   restored.push({id:item.id,createdAt,title:String(item.title||'').slice(0,100),description:String(item.description||'').slice(0,400),location:String(item.location||'').slice(0,100),group:item.group,observedAt:/^\d{4}-\d{2}-\d{2}$/.test(item.observedAt)?item.observedAt:createdAt.slice(0,10),photo});
  }
  // Import as a merge: keep records already present on this device.
  const existing=new Set((await entries()).map(p=>p.id));await restoreEntries(restored.filter(p=>!existing.has(p.id)));
  if(Array.isArray(data.following)){for(const login of data.following.filter(validLogin)){if(!readFollowing().includes(login.toLowerCase()))toggleFollowing(login)}}
  if(!profile.nickname&&data.profile)persistProfile({...profile,nickname:cleanNickname(data.profile.nickname),anonymous:data.profile.anonymous===true});
  $('#profile-dialog').close();await loadRecords();config.syncFollowing();refreshJournal();status(text('saved'));
 }catch{$('#profile-error').textContent=text('loadError')}finally{$('#journal-restore').value=''}
}

function openRecordPhoto(id){
 viewedRecord=id;let dialog=$('#record-viewer');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='record-viewer';dialog.className='record-viewer';dialog.tabIndex=-1;dialog.setAttribute('aria-labelledby','record-viewer-title');document.body.append(dialog);dialog.addEventListener('close',()=>{const id=viewedRecord;viewedRecord=null;document.querySelector('[data-record-photo="'+id+'"]')?.focus()});dialog.addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();const backwards=(event.key==='ArrowLeft')!==(document.documentElement.dir==='rtl');moveRecordPhoto(backwards?-1:1)}})}
 renderRecordPhoto();dialog.showModal();
}
function moveRecordPhoto(step){const focusedId=document.activeElement?.id;const selected=filter==='all'?records:records.filter(p=>p.group===filter),index=selected.findIndex(p=>p.id===viewedRecord),next=selected[index+step];if(!next)return;viewedRecord=next.id;spread=Math.floor((index+step)/(matchMedia('(max-width:600px)').matches?1:2));renderBook();renderRecordPhoto();const focusTarget=focusedId?document.getElementById(focusedId):null;(focusTarget&&!focusTarget.disabled?focusTarget:$('#record-viewer')).focus({preventScroll:true})}
function renderRecordPhoto(){
 const selected=filter==='all'?records:records.filter(p=>p.group===filter),index=selected.findIndex(p=>p.id===viewedRecord),entry=selected[index];if(!entry)return;
 $('#record-viewer').innerHTML=`<header class="record-viewer-bar"><span>${html(text('notebook'))}</span><span>${index+1} / ${selected.length}</span><button id="record-viewer-close" class="icon-close" aria-label="${html(config.tr('Close'))}">×</button></header><div class="record-viewer-layout"><div class="record-viewer-image"><img src="${photo(entry)}" alt="${html(entry.title)}"></div><section class="record-viewer-notes"><span class="eyebrow">${html(config.groupLabel(entry.group))}</span><h2 id="record-viewer-title">${html(entry.title)}</h2><p class="observation-date">${html(displayDate(entry.observedAt))}</p>${entry.location?`<p class="observation-location">⌖ ${html(entry.location)}</p>`:''}<p class="handwritten-note">${html(entry.description)}</p><div class="viewer-page-nav"><button id="record-viewer-prev" aria-label="${html(text('previous'))}" ${index===0?'disabled':''}>←</button><span>${String(index+1).padStart(2,'0')}</span><button id="record-viewer-next" aria-label="${html(text('next'))}" ${index===selected.length-1?'disabled':''}>→</button></div></section></div>`;
 $('#record-viewer-close').onclick=()=>$('#record-viewer').close();$('#record-viewer-prev').onclick=()=>moveRecordPhoto(-1);$('#record-viewer-next').onclick=()=>moveRecordPhoto(1);
}

function openPublicPhoto(post){
 let dialog=$('#public-viewer');if(!dialog){dialog=document.createElement('dialog');dialog.id='public-viewer';dialog.className='record-viewer';dialog.setAttribute('aria-labelledby','public-viewer-title');document.body.append(dialog)}
 dialog.innerHTML=`<header class="record-viewer-bar"><span>${html(text('record'))}</span><button id="public-viewer-close" class="icon-close" aria-label="${html(config.tr('Close'))}">×</button></header><div class="record-viewer-layout"><div class="record-viewer-image"><img src="${html(post.image)}" alt="${html(post.title)}"></div><section class="record-viewer-notes"><div class="viewer-observer">${authorLink(post)}</div><span class="eyebrow">${html(config.groupLabel(post.group||post.category))}</span><h2 id="public-viewer-title">${html(post.title)}</h2><p class="handwritten-note">${html(post.description)}</p><a class="secondary" href="${post.url}" target="_blank" rel="noopener">${html(config.tr('Show comments'))} ↗</a></section></div>`;
 $('#public-viewer-close').onclick=()=>dialog.close();dialog.querySelector('a[href^="#channel/"]')?.addEventListener('click',()=>dialog.close());dialog.showModal();
}
