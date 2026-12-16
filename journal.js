import{highlightSearch}from'./search-highlight.js?v=journal149';
import{avatarInitial}from'./avatar-initial.js?v=journal136';
import{bindIndexKeys}from'./index-keyboard.js?v=journal127';
import{photoKeyStep}from'./photo-keyboard.js?v=journal123';
import{bindCopyLink}from'./copy-link.js?v=journal119';
import{publicPhotoLink}from'./photo-link.js?v=journal119';
import{createSharedPhotoReader}from'./shared-photo.js?v=journal119';
import{bindPhotoDrop}from'./photo-drop.js?v=journal116';
import{singlePhotoText}from'./photo-drop-words.js?v=journal116';
import{bindChannelLink}from'./channel-link.js?v=journal119';
import{searchClearText}from'./search-clear-words.js?v=journal81';
import{bindPhotoRetry,bindPhotoPreviews}from'./photo-retry.js?v=journal90';
import{libraryText}from'./library-words.js?v=journal81';
import{likeButton,remember,focusLibrary,refreshLibrary,captureLibraryOrigin,restoreLibraryOrigin}from'./library.js?v=journal149';
import{photoLayoutText,discoveryText}from'./discovery-words.js?v=journal81';
import{latestObserverPhotos}from'./following-feed.js?v=journal81';
import{filterPublicPosts,publicTaxonFilter}from'./public-filter.js?v=journal81';
import{groupIcon}from'./taxonomy.js?v=journal81';
import{enablePageSwipe}from'./journal-swipe.js?v=journal81';
import{routeFromHash,hashForMode}from'./journal-route.js?v=journal119';
import{readProfile,saveProfile,cleanNickname,readFollowing,toggleFollowing,validLogin}from'./identity.js?v=journal81';
import{entries,saveEntry,preparePhoto,restoreEntries}from'./journal-store.js?v=journal81';
import{journalText}from'./journal-words.js?v=journal81';
import{newPostUrl,parsePost,getPage}from'./github.js?v=journal81';
const $=s=>document.querySelector(s),html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categoryFor={flowering:'Plants',conifers:'Plants',ferns:'Plants',mosses:'Plants',mammals:'Mammals',reptiles:'Reptiles',birds:'Birds',amphibians:'Amphibians',fish:'Fish',insects:'Insects',arachnids:'Other',molluscs:'Other',fungi:'Fungi'};
const bookMedia=matchMedia('(max-width:900px)'),bookPageSize=()=>bookMedia.matches?1:2;
let sharedPhotoReader;
let config,profile=readProfile(),records=[],spread=0,bookAnchor=0,bookQuery='',indexQuery='',mode='discover',filter='all',editing=null,channel=null,channelPosts=[],channelPage=1,channelMore=false,channelBusy=false,channelEpoch=0,channelReturn='mine',viewedRecord=null;
const photos=new Map();
let followingShelfObserver,bookComposing=false,indexComposing=false;
let pendingChannelOrigin=null,channelOrigin=null,stopOriginRestore=null;
let profileErrorKey='',recordErrorKey='',previewEpoch=0,publishingRecord=null,statusTimer=null,channelFilter='all',channelQuery='',channelSearchOpen=false,channelComposing=false,channelError=false,publicSequence=[],publicIndex=0,publicReturnHash='',publicSource='',publicReturnKind='photo',publicOpening=null;
const text=key=>journalText(config.locale(),key),owner=()=>profile.anonymous?text('anonymousName'):profile.nickname||text('untitled');
function photo(entry){if(!photos.has(entry.id))photos.set(entry.id,URL.createObjectURL(entry.photo));return photos.get(entry.id)}
function status(key,kind='note'){clearTimeout(statusTimer);const box=$('#journal-status');box.dataset.kind=kind;box.dataset.messageKey=key;box.textContent=key?text(key):'';if(kind==='success')statusTimer=setTimeout(()=>{box.textContent='';delete box.dataset.kind;delete box.dataset.messageKey},6000)}
function persistProfile(next){try{saveProfile(next);profile=next;return true}catch{status('saveError');return false}}
function displayDate(date,style='long'){if(!date)return'';try{return new Intl.DateTimeFormat(config.locale(),{dateStyle:style}).format(new Date(date.length===10?date+'T12:00:00':date))}catch{return date}}
export function followObserver(login){try{toggleFollowing(login);status('');config.syncFollowing();refreshJournal();return true}catch{status('saveError');return false}}
export function publicName(post){return post.anonymous?text('anonymousName'):post.nickname||post.author}
export function observerFollowButton(post,id=''){
 if(post.anonymous||!validLogin(post.author))return'';const followed=readFollowing().includes(post.author.toLowerCase()),label=text(followed?'subscribed':'subscribe');
 return`<button ${id?`id="${html(id)}" aria-describedby="public-follow-error"`:''} class="post-follow" data-follow-author="${html(post.author)}" aria-pressed="${followed}" aria-label="${html(label+' · '+publicName(post))}"><svg class="ui-icon" aria-hidden="true"><use href="#i-${followed?'check':'plus'}"/></svg><span>${html(label)}</span></button>`;
}
export function authorLink(post){return post.anonymous?`<span class="observer-anonymous">${html(text('anonymousName'))}</span>`:`<a class="observer-link" href="#channel/${encodeURIComponent(post.author)}"><span class="observer-avatar" aria-hidden="true">${html(avatarInitial(publicName(post)))}</span><span><bdi dir="auto">${html(publicName(post))}</bdi><small>${html(text('openChannel'))}</small></span></a>`}
export function emptyFeedText(hasMore){return mode==='following'?(hasMore?text('noMatching'):text('noPosts')):text('noPosts')}
export function initJournal(options){
 config=options;
 sharedPhotoReader=createSharedPhotoReader({tr:config.tr,text,open:post=>openPublicPhoto(post,null,null,true),closePhoto:()=>{const viewer=$('#public-viewer');if(viewer?.open&&viewer.dataset.sharedPhoto)viewer.close()}});
 $('#community').insertAdjacentHTML('afterbegin',`<div class="journal-toolbar"><div><span class="eyebrow" data-j="volume"></span><h1 data-j="notebook"></h1></div><button class="profile-pill" id="profile-open"></button></div><div class="journal-tabs" role="tablist"><button id="journal-discover" role="tab" data-mode="discover" data-j="discover"></button><button id="journal-following" role="tab" data-mode="following" data-j="following"></button><button id="journal-mine" role="tab" data-mode="mine" data-j="mine"></button></div><div id="journal-status" role="status" aria-live="polite"></div><div id="following-shelf"></div><div id="channel-head" hidden></div><form id="journal-search" role="search" hidden><svg class="ui-icon" aria-hidden="true"><use href="#i-search"/></svg><input id="book-query" type="search" autocomplete="off" maxlength="120"><button type="button" id="book-clear" hidden><svg class="ui-icon" aria-hidden="true"><use href="#i-close"/></svg></button><span id="book-match-count" role="status" aria-live="polite"></span></form><section id="notebook-content"></section>`);
 $('#community > .section-top').remove();$('#community > .community-note').remove();
 const applySearch=event=>{if(event.isComposing||bookComposing)return;bookQuery=$('#book-query').value;spread=0;bookAnchor=0;renderBook()};
 $('#book-query').addEventListener('input',applySearch);$('#book-query').addEventListener('compositionstart',()=>bookComposing=true);$('#book-query').addEventListener('compositionend',event=>{bookComposing=false;applySearch(event)});
 $('#book-clear').onclick=clearBookSearch;$('#book-query').addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.isComposing&&!bookComposing&&$('#book-query').value){event.preventDefault();clearBookSearch()}});
 $('#journal-search').onsubmit=event=>{event.preventDefault();if(bookComposing)return;$('#book-query').blur();$('.book-spread')?.scrollIntoView({block:'start',behavior:'instant'})};
 document.body.insertAdjacentHTML('beforeend',`<dialog id="profile-dialog" aria-labelledby="profile-heading"><form id="profile-form"><div class="dialoghead"><div class="dialog-title"><span class="dialog-mark"><svg class="ui-icon" aria-hidden="true"><use href="#i-leaf"/></svg></span><h2 id="profile-heading" data-j="profile"></h2></div><button type="button" id="profile-close" class="icon-close" aria-label="Close"><svg class="ui-icon" aria-hidden="true"><use href="#i-close"/></svg></button></div><div class="profile-content"><div class="identity-preview"><div id="identity-preview-avatar" aria-hidden="true"></div><div class="identity-preview-label"><span id="identity-preview-mode"></span><strong dir="auto" id="identity-preview-name" aria-live="polite"></strong></div></div><div class="identity-fields"><div class="profile-nickname-heading"><label for="profile-nickname" data-j="nickname"></label><output id="profile-nickname-count" for="profile-nickname" aria-live="off"></output></div><input dir="auto" id="profile-nickname" maxlength="30" autocomplete="nickname" aria-describedby="profile-remember profile-error profile-nickname-count"><p class="note" id="profile-remember" data-j="remember"></p></div><div class="anonymous-setting"><label class="check-row"><span data-j="anonymous"></span><input type="checkbox" id="profile-anonymous" role="switch" aria-describedby="profile-privacy"></label><p class="note privacy-note" id="profile-privacy" data-j="privacy"></p></div><div class="restore-area"><label class="restore-button" for="journal-restore"><svg class="ui-icon" aria-hidden="true"><use href="#i-photos"/></svg><span data-j="import"></span><svg class="ui-icon restore-arrow" aria-hidden="true"><use href="#i-arrow"/></svg></label><input id="journal-restore" type="file" accept="application/json,.json" aria-describedby="profile-backup-note"><p class="note" id="profile-backup-note" data-j="backupNote"></p></div></div><div class="profile-footer"><p id="profile-error" role="status"></p><button class="primary" id="profile-save" data-j="save"></button></div></form></dialog>`);
 $('#upload .upload-notes').innerHTML='<p class="note" data-j="privateNotice"></p>';
 $('#upload .upload-notes').insertAdjacentHTML('afterend',`<div class="upload-identity"><label for="upload-nickname" data-j="nickname"></label><input dir="auto" id="upload-nickname" maxlength="30" autocomplete="nickname"><label class="check-row"><input id="upload-anonymous" type="checkbox"><span data-j="anonymous"></span></label></div><label for="record-photo" class="photo-picker"><svg class="ui-icon" aria-hidden="true"><use href="#i-camera"/></svg><strong data-j="choosePhoto"></strong><span data-j="photoHint"></span><img id="record-preview" hidden alt=""></label><input id="record-photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required><div class="record-fields"><div><label for="record-date" data-j="date"></label><input id="record-date" type="date" required></div><div><label for="record-location" data-j="location"></label><input id="record-location" dir="auto" maxlength="100"></div></div>`);
 $('#upload .form-submit').innerHTML='<span data-j="savePrivate"></span>';$('#upload').insertAdjacentHTML('beforeend','<p id="record-error" role="status"></p>');
 arrangeRecordEditor();
 $('#journal-restore').onchange=restore;$('#profile-nickname').oninput=()=>{clearProfileError();previewIdentity()};$('#profile-anonymous').onchange=()=>{clearProfileError();previewIdentity()};
 $('#profile-open').onclick=openProfile;$('#profile-close').onclick=()=>$('#profile-dialog').close();
 $('#profile-form').onsubmit=e=>{e.preventDefault();const next={...profile,nickname:cleanNickname($('#profile-nickname').value),anonymous:$('#profile-anonymous').checked};if(!next.anonymous&&!next.nickname){setProfileError('selectNickname');$('#profile-nickname').setAttribute('aria-invalid','true');$('#profile-nickname').focus();return}if(persistProfile(next)){$('#profile-dialog').close();refreshJournal();status('saved','success')}else{setProfileError('saveError')}};
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>navigateMode(b.dataset.mode));
 $('#upload').onsubmit=saveObservation;
 $('#record-photo').onchange=updateRecordPreview;
 bindPhotoDrop({picker:$('.photo-picker'),input:$('#record-photo'),dialog:$('#dialog'),enabled:()=>!$('#draft-photo-viewer')?.open&&!$('#upload .form-submit').disabled,onMultiple:()=>{setRecordError('singlePhoto')},onError:()=>{setRecordError('photoError')}});
 $('#dialog').addEventListener('close',clearRecordPreview);
 document.addEventListener('click',event=>{if(!event.target.closest('.book-tools'))$('.storage-disclosure[open]')?.removeAttribute('open');const publicPhoto=event.target.closest('[data-public-photo],[data-public-comments]');if(publicPhoto){const source=publicPhoto.closest('.channel-grid')?channelPosts:config.visiblePosts(),post=source.find(p=>p.id===Number(publicPhoto.dataset.publicPhoto||publicPhoto.dataset.publicComments));if(post)openPublicPhoto(post,publicPhoto)}const target=event.target.closest('[data-open-upload],#open');if(target)openRecord();const visit=event.target.closest('a[href^="#channel/"]');if(visit){event.preventDefault();if(!channel)pendingChannelOrigin=captureChannelOrigin(visit);location.hash=visit.getAttribute('href')}});
 enablePageSwipe($('#notebook-content'),'.book-spread',step=>turnBook(spread+step));
 const measureChrome=()=>{document.documentElement.style.setProperty('--journal-nav-inset',($('.mobile-nav')?.getBoundingClientRect().height||0)+'px');document.documentElement.style.setProperty('--journal-header-height',($('.header')?.getBoundingClientRect().height||0)+'px');document.documentElement.style.setProperty('--journal-tabs-height',($('.journal-tabs')?.getBoundingClientRect().height||0)+'px')};
 const chromeObserver=new ResizeObserver(measureChrome);for(const element of [$('.mobile-nav'),$('.header'),$('.journal-tabs')])if(element)chromeObserver.observe(element);measureChrome();
 document.addEventListener('keydown',event=>{const disclosure=$('.storage-disclosure[open]');if(event.key==='Escape'&&disclosure&&!document.querySelector('dialog[open]')){event.preventDefault();disclosure.removeAttribute('open');disclosure.querySelector('summary').focus({preventScroll:true})}});
 window.addEventListener('resize',()=>{revealChannelGroup();revealBookGroup()});
 bookMedia.addEventListener('change',()=>{spread=Math.floor(bookAnchor/bookPageSize());renderBook()});refreshJournal();loadRecords();
}
function syncJournalNavigation(){
 if(!config)return;const key=channel?'discover':mode==='mine'?'notebook':mode==='following'?'following':'discover',heading=$('#community h1');heading.dataset.j=key;heading.textContent=text(key);if(document.body.dataset.view==='community')document.title=text(key);config.syncNavigation();
}
export function refreshJournal(){
 if(!config)return;syncJournalNavigation();document.querySelectorAll('[data-j]').forEach(e=>e.textContent=text(e.dataset.j));const statusBox=$('#journal-status');if(statusBox.dataset.messageKey)statusBox.textContent=text(statusBox.dataset.messageKey);
 document.querySelectorAll('[data-t="Shared photos"]').forEach(e=>e.textContent=text('notebook'));
 $('#profile-open').innerHTML=`<span class="observer-avatar" aria-hidden="true">${profile.nickname||profile.anonymous?html(avatarInitial(owner())):'<svg class="ui-icon" aria-hidden="true"><use href="#i-leaf"/></svg>'}</span><span dir="auto">${html(profile.nickname||profile.anonymous?owner():text('profile'))}</span><span class="profile-gear" aria-hidden="true">⚙</span>`;$('#profile-open').setAttribute('aria-label',text('profile')+(profile.nickname||profile.anonymous?' · '+owner():''));$('.journal-tabs').setAttribute('aria-label',text('notebook'));
 $('#upload-heading').textContent=text(editing?'edit':'add');$('#profile-close').setAttribute('aria-label',config.tr('Close'));
 $('#record-location').placeholder=text('locationHint');$('#record-photo').setAttribute('aria-label',text('choosePhoto'));$('#journal-restore').setAttribute('aria-label',text('import'));if($('#profile-dialog').open)previewIdentity();syncRecordGroups();previewUploadIdentity();syncDraftPhoto();syncRecordFieldCounts();syncRecordError();sharedPhotoReader?.refresh();
 document.querySelectorAll('[data-mode]').forEach(b=>{b.setAttribute('aria-selected',b.dataset.mode===mode);b.classList.toggle('selected',b.dataset.mode===mode)});
 renderBook();renderFollowing();if(channel)renderChannel();if(viewedRecord)renderRecordPhoto(true);if($('#public-viewer')?.open)renderPublicPhoto(true);if(publishingRecord&&$('#publish-dialog')?.open)renderPublish();
}
function setProfileError(key=''){profileErrorKey=key;syncProfileError()}
function syncProfileError(){const error=$('#profile-error');if(!error)return;const message=profileErrorKey?text(profileErrorKey):'';if(error.textContent!==message)error.textContent=message}
function clearProfileError(){setProfileError();$('#profile-nickname').removeAttribute('aria-invalid')}
function openProfile(){clearProfileError();$('#profile-nickname').value=profile.nickname;$('#profile-anonymous').checked=profile.anonymous;previewIdentity();$('#profile-dialog').showModal();$('.profile-content').scrollTop=0}
function previewIdentity(){const nickname=cleanNickname($('#profile-nickname').value),anonymous=$('#profile-anonymous').checked,name=anonymous?text('anonymousName'):nickname||text('untitled');$('#identity-preview-mode').textContent=text(anonymous?'anonymous':'nickname');$('#profile-nickname-count').textContent=new Intl.NumberFormat(config.locale()).format($('#profile-nickname').value.length)+' / '+new Intl.NumberFormat(config.locale()).format($('#profile-nickname').maxLength);$('#identity-preview-name').textContent=name;$('#identity-preview-avatar').innerHTML=anonymous||!nickname?'<svg class="ui-icon"><use href="#i-leaf"/></svg>':html(avatarInitial(nickname));$('.identity-preview').classList.toggle('is-anonymous',anonymous);syncProfileError()}
function openRecord(entry=null){
 clearRecordPreview();
 editing=entry;$('#upload').reset();$('#upload-nickname').value=profile.nickname;$('#upload-anonymous').checked=profile.anonymous;$('#upload-nickname').removeAttribute('aria-invalid');$('.upload-identity').open=!profile.nickname&&!profile.anonymous;previewUploadIdentity();$('#record-date').value=entry?.observedAt||new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);$('#record-location').value=entry?.location||'';$('#title').value=entry?.title||'';$('#description').value=entry?.description||'';$('#category').value=entry?.group||'insects';syncRecordGroups();$('.record-group-picker').open=false;$('#record-photo').required=!entry;$('#record-preview').hidden=!entry;if(entry)$('#record-preview').src=photo(entry);syncDraftPhoto();syncRecordFieldCounts();setRecordError();$('#upload-heading').textContent=text(entry?'edit':'add');if(!$('#dialog').open)$('#dialog').showModal();
}
function arrangeRecordEditor(){
 const form=$('#upload'),body=document.createElement('div'),visual=document.createElement('div'),fields=document.createElement('div'),footer=document.createElement('div');
 body.className='record-editor-body';visual.className='record-editor-photo';fields.className='record-editor-details';footer.className='record-editor-footer';
 visual.innerHTML='<div class="record-editor-kicker"><svg class="ui-icon" aria-hidden="true"><use href="#i-leaf"/></svg><span data-j="volume"></span><button type="button" id="record-preview-open" aria-haspopup="dialog" hidden><svg class="ui-icon" aria-hidden="true"><use href="#i-search"/></svg></button></div>';
 visual.append($('.photo-picker'),$('#record-photo'));visual.append($('#upload .upload-notes'));
 for(const id of ['title','category'])fields.append(form.querySelector(`label[for="${id}"]`),$('#'+id));
 fields.append($('.record-fields'),form.querySelector('label[for="description"]'),$('#description'));
 footer.append($('#record-error'),$('.form-submit'));body.append(arrangeUploadIdentity(),visual,fields);form.append(body,footer);
 arrangeRecordGroups();
 arrangeRecordFieldCounts();
 $('.photo-picker').insertAdjacentHTML('afterbegin','<span class="photo-corner photo-corner-start" aria-hidden="true"></span><span class="photo-corner photo-corner-end" aria-hidden="true"></span>');
 $('#record-photo').setAttribute('aria-label',text('choosePhoto'));$('#record-photo').setAttribute('aria-describedby','record-photo-hint');$('.photo-picker span[data-j="photoHint"]').id='record-photo-hint';
 document.body.insertAdjacentHTML('beforeend','<dialog id="draft-photo-viewer" aria-labelledby="draft-photo-title"><header class="draft-photo-header"><h2 id="draft-photo-title" dir="auto"></h2><button type="button" id="draft-photo-close"><svg class="ui-icon" aria-hidden="true"><use href="#i-close"/></svg></button></header><img id="draft-photo-image" alt=""></dialog>');
 $('#record-preview-open').onclick=()=>{const preview=$('#record-preview');if(preview.hidden||!preview.getAttribute('src'))return;const title=$('#title').value.trim()||config.tr('Photo');$('#draft-photo-title').textContent=title;$('#draft-photo-image').alt=title;$('#draft-photo-image').src=preview.src;$('#draft-photo-viewer').showModal();$('#draft-photo-close').focus({preventScroll:true})};
 $('#draft-photo-close').onclick=()=>$('#draft-photo-viewer').close();
 $('#draft-photo-viewer').addEventListener('close',()=>{$('#draft-photo-image').removeAttribute('src');if($('#dialog').open&&!$('#record-preview-open').hidden)$('#record-preview-open').focus({preventScroll:true})});
 $('#title').addEventListener('input',syncDraftPhoto);
 syncDraftPhoto();
}
function arrangeRecordFieldCounts(){
 for(const id of ['title','record-location','description']){const field=$('#'+id),label=document.querySelector('label[for="'+id+'"]'),heading=document.createElement('div'),count=document.createElement('output');heading.className='record-field-heading';label.before(heading);count.id=id+'-count';count.setAttribute('for',id);count.setAttribute('aria-live','off');heading.append(label,count);field.setAttribute('aria-describedby',[field.getAttribute('aria-describedby'),count.id].filter(Boolean).join(' '));field.addEventListener('input',syncRecordFieldCounts)}
 const locationLabel=document.querySelector('label[for="record-location"]');locationLabel.removeAttribute('data-j');locationLabel.innerHTML='<span data-j="location"></span><small id="record-location-optional" class="optional-label"></small>';
 syncRecordFieldCounts();
}
function syncRecordFieldCounts(){
 const number=new Intl.NumberFormat(config.locale());for(const id of ['title','record-location','description']){const count=$('#'+id+'-count');if(!count)continue;const field=$('#'+id);count.textContent=number.format(field.value.length)+' / '+number.format(field.maxLength);count.dataset.full=String(field.value.length>=field.maxLength)}
 if($('#record-location-optional'))$('#record-location-optional').textContent=libraryText(config.locale(),'optional');
}
function arrangeUploadIdentity(){
 const original=$('.upload-identity'),details=document.createElement('details');details.className='upload-identity';
 details.innerHTML=`<summary id="upload-identity-summary"><span id="upload-identity-avatar" class="observer-avatar" aria-hidden="true"></span><span class="upload-identity-heading"><small data-j="profile"></small><strong id="upload-identity-name" dir="auto"></strong></span><svg class="ui-icon" aria-hidden="true"><use href="#i-pencil"/></svg></summary><div class="upload-identity-fields"><div class="upload-name-field"></div></div>`;
 details.querySelector('.upload-name-field').append(original.querySelector('label[for="upload-nickname"]'),$('#upload-nickname'));
 const anonymous=original.querySelector('.check-row');anonymous.append($('#upload-anonymous'));$('#upload-anonymous').setAttribute('role','switch');details.querySelector('.upload-identity-fields').append(anonymous);original.replaceWith(details);
 const update=()=>{if($('#upload-nickname').hasAttribute('aria-invalid')){$('#upload-nickname').removeAttribute('aria-invalid');if(recordErrorKey==='selectNickname')setRecordError()}previewUploadIdentity()};
 $('#upload-nickname').addEventListener('input',update);$('#upload-anonymous').addEventListener('change',update);
 details.addEventListener('keydown',event=>{if(event.key==='Escape'&&details.open){event.preventDefault();event.stopPropagation();details.open=false;$('#upload-identity-summary').focus()}});
 return details;
}
function previewUploadIdentity(){
 if(!$('#upload-identity-name'))return;const nickname=cleanNickname($('#upload-nickname').value),anonymous=$('#upload-anonymous').checked;
 $('#upload-identity-name').textContent=anonymous?text('anonymousName'):nickname||text('nickname');$('#upload-identity-avatar').innerHTML=anonymous||!nickname?'<svg class="ui-icon"><use href="#i-leaf"/></svg>':html(avatarInitial(nickname));

}
function arrangeRecordGroups(){
 const select=$('#category'),label=document.querySelector('label[for="category"]');select.hidden=true;label.id='record-category-label';label.removeAttribute('for');
 const kingdomOf=group=>categoryFor[group]==='Plants'?'Plants':group==='fungi'?'Fungi':'Animals';
 select.insertAdjacentHTML('afterend',`<details class="record-group-picker"><summary id="record-group-summary" aria-labelledby="record-category-label record-group-name"><svg class="ui-icon" aria-hidden="true"><use id="record-group-icon"/></svg><span id="record-group-name"></span><svg class="ui-icon group-picker-chevron" aria-hidden="true"><use href="#i-arrow"/></svg></summary><div class="record-group-options">${['Plants','Animals','Fungi'].map(kingdom=>`<section class="record-group-section" aria-labelledby="record-kingdom-${kingdom}"><h3 id="record-kingdom-${kingdom}" data-record-kingdom="${kingdom}"></h3><div class="record-group-grid">${Object.keys(categoryFor).filter(group=>kingdomOf(group)===kingdom).map(group=>`<button type="button" data-record-group="${group}"><svg class="ui-icon" aria-hidden="true"><use href="#i-${groupIcon(group)}"/></svg><span></span></button>`).join('')}</div></section>`).join('')}</div></details>`);
 select.addEventListener('change',syncRecordGroups);
 $('.record-group-picker').addEventListener('keydown',event=>{if(event.key==='Escape'&&event.currentTarget.open){event.preventDefault();event.stopPropagation();event.currentTarget.open=false;$('#record-group-summary').focus()}});
 document.querySelectorAll('[data-record-group]').forEach(button=>button.onclick=()=>{select.value=button.dataset.recordGroup;select.dispatchEvent(new Event('change',{bubbles:true}));$('.record-group-picker').open=false;$('#record-group-summary').focus()});
 syncRecordGroups();
}
function syncRecordGroups(){
 if(!$('#record-group-summary'))return;const group=$('#category').value;
 $('#record-group-name').textContent=config.groupLabel(group);$('#record-group-icon').setAttribute('href','#i-'+groupIcon(group));
 document.querySelectorAll('[data-record-kingdom]').forEach(label=>label.textContent=config.tr(label.dataset.recordKingdom));
 document.querySelectorAll('[data-record-group]').forEach(button=>{button.setAttribute('aria-pressed',String(button.dataset.recordGroup===group));button.querySelector('span').textContent=config.groupLabel(button.dataset.recordGroup)});
}
function syncDraftPhoto(){
 const button=$('#record-preview-open');if(!button)return;const title=$('#title').value.trim(),preview=$('#record-preview');button.hidden=preview.hidden||!preview.getAttribute('src');button.setAttribute('aria-label',config.tr('Photo')+(title?' · '+title:''));button.title=config.tr('Photo');$('#draft-photo-close').setAttribute('aria-label',config.tr('Close'));if($('#draft-photo-viewer').open){$('#draft-photo-title').textContent=title||config.tr('Photo');$('#draft-photo-image').alt=title||config.tr('Photo')}
}
function setRecordError(key=''){recordErrorKey=key;syncRecordError()}
function syncRecordError(){
 const error=$('#record-error');if(!error)return;const message=recordErrorKey==='singlePhoto'?singlePhotoText(config.locale()):recordErrorKey?text(recordErrorKey):'';if(error.textContent!==message)error.textContent=message;
}
function clearRecordPreview(){
 previewEpoch++;const preview=$('#record-preview');if(preview.dataset.url){URL.revokeObjectURL(preview.dataset.url);delete preview.dataset.url}preview.hidden=true;preview.removeAttribute('src');syncDraftPhoto();if($('#draft-photo-viewer')?.open)$('#draft-photo-viewer').close();
}
async function updateRecordPreview(){
 clearRecordPreview();const epoch=previewEpoch,preview=$('#record-preview'),file=$('#record-photo').files[0];setRecordError();
 if(!file){if(editing){preview.src=photo(editing);preview.hidden=false;syncDraftPhoto()}return}
 try{const blob=await preparePhoto(file);if(epoch!==previewEpoch)return;preview.dataset.url=URL.createObjectURL(blob);preview.src=preview.dataset.url;preview.hidden=false;syncDraftPhoto()}catch{if(epoch===previewEpoch)setRecordError('photoError')}
}
async function saveObservation(event){
 event.preventDefault();const form=event.currentTarget,submit=form.querySelector('.form-submit');if(submit.disabled)return;
 const next={...profile,nickname:cleanNickname($('#upload-nickname').value),anonymous:$('#upload-anonymous').checked};if(!next.anonymous&&!next.nickname){setRecordError('selectNickname');$('#upload-nickname').setAttribute('aria-invalid','true');$('.upload-identity').open=true;$('#upload-nickname').focus();return}
 submit.disabled=true;try{const file=$('#record-photo').files[0];let blob=editing?.photo;try{if(file)blob=await preparePhoto(file);if(!blob)throw Error()}catch{setRecordError('photoError');return}
 const record={id:editing?.id||crypto.randomUUID(),createdAt:editing?.createdAt||new Date().toISOString(),title:form.elements.title.value.trim(),description:form.elements.description.value.trim(),group:form.elements.category.value,observedAt:$('#record-date').value,location:$('#record-location').value.trim(),photo:blob};
 await saveEntry(record);records=records.map(saved=>saved.id===record.id?record:saved);if(photos.has(record.id)){URL.revokeObjectURL(photos.get(record.id));photos.delete(record.id)}const profileSaved=persistProfile(next);refreshJournal();editing=null;$('#dialog').close();filter='all';bookQuery='';await loadRecords();bookAnchor=Math.max(0,records.findIndex(p=>p.id===record.id));spread=Math.floor(bookAnchor/bookPageSize());renderBook();navigateMode('mine');config.showCommunity();status(profileSaved?'recordSaved':'saveError',profileSaved?'success':'note');
 }catch{setRecordError('saveError')}finally{submit.disabled=false}
}
export function libraryRecords(){return records.map(p=>({...p,image:photo(p)}))}
async function loadRecords(){try{records=await entries();renderBook();refreshLibrary()}catch{status('loadError')}}
function clearBookSearch(){bookComposing=false;bookQuery='';$('#book-query').value='';spread=0;bookAnchor=0;renderBook();$('#book-query').focus({preventScroll:true})}
function matchingRecords(query=bookQuery,pool=records){
 const terms=query.normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean);
 return terms.length?pool.filter(p=>{const value=[p.title,p.description,p.location,p.observedAt,displayDate(p.observedAt)].filter(Boolean).join(' ').normalize('NFKC').toLowerCase();return terms.every(term=>value.includes(term))}):pool;
}
function selectedRecords(){const matches=matchingRecords();return filter==='all'?matches:matches.filter(p=>p.group===filter)}
function coverEngraving(){
 if(filter==='all')return `<svg viewBox="0 0 160 180"><g fill="none" stroke="currentColor" stroke-width="1.1"><ellipse cx="85" cy="91" rx="7" ry="31"/><path d="M83 62Q71 42 68 49M88 62Q101 42 104 49M77 79Q46 28 20 38Q10 67 34 85Q59 100 78 89M92 79Q123 28 149 38Q159 67 135 85Q110 100 91 89M78 91Q39 76 33 111Q46 145 79 111M91 91Q130 76 136 111Q123 145 90 111M79 80L28 46M78 86L27 66M79 97L42 111M80 103L58 124M91 80L141 46M92 86L142 66M91 97L127 111M90 103L111 124M84 66v51M16 165Q56 151 67 130M31 159Q7 144 12 133Q33 132 31 159M43 151Q37 125 51 122Q65 137 43 151M22 162Q32 177 45 167Q39 155 22 162"/><circle cx="46" cy="65" r="9"/><circle cx="123" cy="65" r="9"/><circle cx="55" cy="105" r="5"/><circle cx="114" cy="105" r="5"/></g></svg>`;
 return `<svg viewBox="0 0 160 180" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="80" cy="85" r="61" stroke-width=".8" opacity=".5"/><circle cx="80" cy="85" r="66" stroke-width=".6" opacity=".3"/><path d="M80 12v9m0 128v9M7 85h9m128 0h9M33 38l5 5m84 84 5 5M33 132l5-5m84-84 5-5M63 166h34" stroke-width="1" opacity=".7"/><use href="#i-${groupIcon(filter)}" x="38" y="43" width="84" height="84" stroke-width=".7"/></svg>`;
}
function revealBookGroup(){
 if(!isMine()||document.body.dataset.view!=='community')return;
 const rail=$('.book-filters'),choice=rail?.querySelector('[aria-pressed="true"]');if(!choice)return;
 const box=rail.getBoundingClientRect(),item=choice.getBoundingClientRect();if(!box.width)return;
 if(item.left<box.left)rail.scrollLeft+=item.left-box.left-4;else if(item.right>box.right)rail.scrollLeft+=item.right-box.right+4;
}
function renderBook(){
 if(!config)return;const selected=selectedRecords(),count=selected.length,pageSize=bookPageSize(),pages=Math.max(1,Math.ceil(count/pageSize));spread=Math.min(spread,pages-1);bookAnchor=Math.min(bookAnchor,Math.max(0,count-1));
 const matches=matchingRecords(),filters=[...new Set(records.map(p=>p.group))],previousIndexScroll=$('#record-index')?.scrollLeft||0,previousFilterScroll=$('.book-filters')?.scrollLeft||0,previousFilterLocale=$('.book-filters')?.dataset.locale;
 $('#journal-search').hidden=!isMine()||!records.length;const searchLabel=[config.tr('Title'),config.tr('Description'),text('location'),text('date')].join(' · ');$('#book-query').placeholder=searchLabel;$('#book-query').setAttribute('aria-label',searchLabel);$('#book-clear').hidden=!bookQuery;$('#book-clear').setAttribute('aria-label',searchClearText(config.locale()));$('#book-clear').title=searchClearText(config.locale());if(!bookComposing&&$('#book-query').value!==bookQuery)$('#book-query').value=bookQuery;
 $('#book-match-count').textContent=new Intl.NumberFormat(config.locale()).format(count)+' / '+new Intl.NumberFormat(config.locale()).format(records.length);$('#book-match-count').setAttribute('aria-label',text('record')+' '+count+' / '+records.length);
 const recordIndex=count>1?`<nav id="record-index" class="record-index" aria-label="${html(text('record'))}">${selected.map((p,i)=>`<button class="record-index-item" data-book-index="${i}" aria-pressed="${Math.floor(i/pageSize)===spread}" aria-label="${i+1}. ${html(p.title)}"><span class="index-photo"><img src="${photo(p)}" alt="" loading="lazy"></span><span class="index-number">${String(i+1).padStart(2,'0')}</span><span class="index-caption" dir="auto">${highlightSearch(p.title,bookQuery)}</span></button>`).join('')}</nav>`:'';
 $('#notebook-content').innerHTML=`<div class="book-layout ${records.length?'has-records':''}"><aside class="book-index"><div class="personal-cover ${count?'has-cover-photo':''}" data-cover-group="${filter}"><div class="cover-imprint"><span class="eyebrow">${html(text('volume'))}</span><h2 dir="auto">${html(owner())}</h2><p><span>${html(text('pages'))}</span><strong>${records.length}</strong></p>${filter!=='all'?`<span class="cover-section">${html(config.groupLabel(filter))}</span>`:''}</div><div class="cover-engraving ${filter==='all'?'':'is-section'}" aria-hidden="true">${coverEngraving()}</div>${count?`<div class="cover-specimen" aria-hidden="true" data-cover-record="${html(selected[0].id)}"><img src="${photo(selected[0])}" alt=""><span class="cover-photo-corner a"></span><span class="cover-photo-corner b"></span></div>`:''}<span class="cover-corner" aria-hidden="true"></span></div><nav class="book-filters" data-locale="${html(config.locale())}" aria-label="${html(config.tr('Category'))}"><button data-filter="all" aria-pressed="${filter==='all'}">${html(text('all'))}<span>${matches.length}</span></button>${filters.map(g=>`<button data-filter="${g}" aria-pressed="${filter===g}"><svg class="ui-icon" aria-hidden="true"><use href="#i-${groupIcon(g)}"/></svg><span class="filter-label">${html(config.groupLabel(g))}</span><span>${matches.filter(p=>p.group===g).length}</span></button>`).join('')}</nav><button class="book-add" data-open-upload>＋ ${html(text('add'))}</button><div class="book-tools">${records.length?`<button class="text-button" id="backup-journal">↓ ${html(text('export'))}</button>`:''}<details class="storage-disclosure"><summary aria-label="${html(text('local'))}"><svg class="ui-icon" aria-hidden="true"><use href="#i-info"/></svg><span class="storage-summary-text">${html(text('local'))}</span></summary><div class="storage-popover"><strong>${html(text('local'))}</strong><p class="storage-note">${html(text('privateNotice'))}</p></div></details></div></aside><div class="bound-book"><div class="book-ribbon" aria-hidden="true"></div><div class="book-running-title"><span>${html(text('notebook'))}</span><span>${html(text('local'))}</span></div><div class="book-spread">${count?selected.slice(spread*pageSize,spread*pageSize+pageSize).map((p,i)=>recordPage(p,spread*pageSize+i+1)).join('')+(pageSize===2&&count%2&&spread===pages-1?emptyPage(false):''):(records.length?noMatchingPage():emptyPage(true))+emptyPage(false)}</div><nav class="book-pagination" tabindex="-1" aria-label="${html(text('record'))}" ${count>1?'':'hidden'}><button id="book-prev" ${spread===0?'disabled':''} aria-label="${html(text('previous'))}">${document.documentElement.dir==='rtl'?'→':'←'}</button><div class="book-page-position"><span role="status" aria-live="polite">${new Intl.NumberFormat(config.locale()).format(spread+1)} / ${new Intl.NumberFormat(config.locale()).format(pages)}</span>${count>1?`<button type="button" id="record-jump" value="${bookAnchor}" aria-haspopup="dialog" aria-expanded="${Boolean($('#book-index-dialog')?.open)}" aria-label="${html(text('record')+': '+selected[bookAnchor].title)}"><img class="record-jump-photo" src="${photo(selected[bookAnchor])}" alt="" width="28" height="28"><span>${String(bookAnchor+1).padStart(2,'0')} · <bdi>${html(selected[bookAnchor].title)}</bdi></span><svg class="ui-icon" aria-hidden="true"><use href="#i-grid"/></svg></button>`:''}</div><button id="book-next" ${spread===pages-1?'disabled':''} aria-label="${html(text('next'))}">${document.documentElement.dir==='rtl'?'←':'→'}</button></nav>${recordIndex}</div></div>`;
 $('#book-prev').onclick=()=>turnBook(spread-1,'#book-prev',true);$('#book-next').onclick=()=>turnBook(spread+1,'#book-next',true);document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;spread=0;bookAnchor=0;renderBook();$('.book-filters [aria-pressed="true"]').focus({preventScroll:true});revealBookGroup()});
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openRecord(records.find(p=>p.id===b.dataset.edit)));
 document.querySelectorAll('[data-publish]').forEach(b=>b.onclick=()=>publish(records.find(p=>p.id===b.dataset.publish)));
 document.querySelectorAll('[data-download]').forEach(b=>b.onclick=()=>download(photo(records.find(p=>p.id===b.dataset.download)),b.dataset.download+'.jpg'));
 document.querySelectorAll('[data-record-photo]').forEach(b=>b.onclick=()=>openRecordPhoto(b.dataset.recordPhoto));
 if($('#record-index'))$('#record-index').scrollLeft=previousIndexScroll;$('.book-filters').scrollLeft=previousFilterScroll;if(previousFilterLocale!==config.locale())revealBookGroup();
 const jumpTo=(index,selector)=>{if(selected[index])turnBook(Math.floor(index/pageSize),selector,true,index)};
 document.querySelectorAll('[data-book-index]').forEach(b=>b.onclick=()=>jumpTo(Number(b.dataset.bookIndex),'[data-book-index="'+b.dataset.bookIndex+'"]'));
 if($('#record-jump'))$('#record-jump').onclick=openRecordIndex;
 if($('#backup-journal'))$('#backup-journal').onclick=backup;
 if($('#book-reset-search'))$('#book-reset-search').onclick=()=>{bookQuery='';filter='all';spread=0;bookAnchor=0;renderBook();revealBookGroup();$('#book-query').focus()};
 if($('#book-index-dialog')?.open)renderRecordIndex();
}
function openRecordIndex(){
 let dialog=$('#book-index-dialog');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='book-index-dialog';dialog.setAttribute('aria-labelledby','book-index-heading');dialog.addEventListener('close',()=>{indexComposing=false;const trigger=$('#record-jump');trigger?.setAttribute('aria-expanded','false');(trigger||$('#journal-mine'))?.focus({preventScroll:true})});document.body.append(dialog)}
 indexComposing=false;indexQuery='';renderRecordIndex();dialog.showModal();$('#record-jump')?.setAttribute('aria-expanded','true');
 const current=dialog.querySelector('[aria-current="true"]');current?.focus({preventScroll:true});current?.scrollIntoView({block:'nearest',behavior:'instant'});
}
function renderRecordIndex(){
 if(indexComposing)return;
 const dialog=$('#book-index-dialog'),selected=selectedRecords();if(!dialog)return;
 const scroll=dialog.querySelector('.book-index-grid')?.scrollTop||0,focused=dialog.contains(document.activeElement)?document.activeElement.id:null;
 const input=dialog.querySelector('#book-index-query'),selection=input?[input.selectionStart,input.selectionEnd,input.selectionDirection]:null,searchLabel=[config.tr('Title'),config.tr('Description'),text('location'),text('date')].join(' · ');
 dialog.innerHTML=`<div class="dialoghead"><div class="dialog-title"><span class="dialog-mark"><svg class="ui-icon" aria-hidden="true"><use href="#i-grid"/></svg></span><div><h2 id="book-index-heading">${html(text('record'))}</h2><p>${html(filter==='all'?text('all'):config.groupLabel(filter))} · ${new Intl.NumberFormat(config.locale()).format(selected.length)}</p></div></div><button id="book-index-close" class="icon-close" aria-label="${html(config.tr('Close'))}"><svg class="ui-icon" aria-hidden="true"><use href="#i-close"/></svg></button></div><form id="book-index-search" role="search"><div class="book-index-search-field"><svg class="ui-icon" aria-hidden="true"><use href="#i-search"/></svg><input id="book-index-query" type="search" maxlength="120" autocomplete="off" value="${html(indexQuery)}" aria-label="${html(searchLabel)}" placeholder="${html(searchLabel)}"><button type="button" id="book-index-clear" aria-label="${html(searchClearText(config.locale()))}" title="${html(searchClearText(config.locale()))}"><svg class="ui-icon" aria-hidden="true"><use href="#i-close"/></svg></button></div><output id="book-index-count" aria-live="polite"></output></form><div class="book-index-grid"></div>`;
 $('#book-index-close').onclick=()=>dialog.close();bindIndexKeys(dialog.querySelector('.book-index-grid'));
 const search=event=>{if(event.isComposing||indexComposing)return;indexQuery=$('#book-index-query').value;renderRecordIndexChoices(true)};
 $('#book-index-query').addEventListener('input',search);$('#book-index-query').addEventListener('compositionstart',()=>indexComposing=true);$('#book-index-query').addEventListener('compositionend',event=>{indexComposing=false;search(event);renderRecordIndex()});$('#book-index-search').onsubmit=event=>event.preventDefault();
 $('#book-index-clear').onclick=clearIndexSearch;$('#book-index-query').addEventListener('keydown',event=>{if(event.isComposing||indexComposing)return;if(event.key==='Escape'&&indexQuery){event.preventDefault();clearIndexSearch()}else if(event.key==='ArrowDown'){const first=dialog.querySelector('[data-record-choice]');if(first){event.preventDefault();first.focus()}}});
 renderRecordIndexChoices();dialog.querySelector('.book-index-grid').scrollTop=scroll;if(focused)(document.getElementById(focused)||$('#book-index-query')).focus({preventScroll:true});if(selection&&focused==='book-index-query')$('#book-index-query').setSelectionRange(...selection);
}
function clearIndexSearch(){indexComposing=false;indexQuery='';$('#book-index-query').value='';renderRecordIndexChoices(true);$('#book-index-query').focus({preventScroll:true})}
function renderRecordIndexChoices(reset=false){
 const dialog=$('#book-index-dialog'),selected=selectedRecords(),matches=new Set(matchingRecords(indexQuery,selected).map(entry=>entry.id)),choices=selected.map((entry,i)=>({entry,i})).filter(({entry})=>matches.has(entry.id)),grid=dialog.querySelector('.book-index-grid'),scroll=reset?0:grid.scrollTop;
 $('#book-index-clear').hidden=!indexQuery;$('#book-index-count').textContent=new Intl.NumberFormat(config.locale()).format(choices.length)+' / '+new Intl.NumberFormat(config.locale()).format(selected.length);$('#book-index-count').setAttribute('aria-label',text('record')+' '+$('#book-index-count').textContent);
 grid.innerHTML=choices.length?choices.map(({entry,i})=>`<button type="button" class="book-index-choice" id="record-choice-${i}" data-record-choice="${i}" aria-current="${i===bookAnchor}" aria-label="${html([`${i+1}. ${entry.title}`,entry.observedAt?`${text('date')}: ${displayDate(entry.observedAt)}`:'',entry.location?`${text('location')}: ${entry.location}`:''].filter(Boolean).join(' · '))}"><span class="book-index-meta"><span class="book-index-number">${String(i+1).padStart(2,'0')}${i===bookAnchor?'<span class="book-index-check" aria-hidden="true"><svg class="ui-icon"><use href="#i-check"/></svg></span>':''}</span>${entry.observedAt?`<time datetime="${html(entry.observedAt)}">${html(displayDate(entry.observedAt,'medium'))}</time>`:''}</span><span class="book-index-photo"><img src="${photo(entry)}" alt="" loading="lazy"></span><strong dir="auto">${highlightSearch(entry.title,indexQuery)}</strong>${entry.location?`<span class="book-index-location" dir="auto" title="${html(entry.location)}">${html(entry.location)}</span>`:''}<span class="book-index-group"><svg class="ui-icon" aria-hidden="true"><use href="#i-${groupIcon(entry.group)}"/></svg>${html(config.groupLabel(entry.group))}</span></button>`).join(''):`<p id="book-index-empty" role="status"><svg class="ui-icon" aria-hidden="true"><use href="#i-book"/></svg><span>${html(config.tr('No results'))}</span></p>`;
 dialog.querySelectorAll('[data-record-choice]').forEach(button=>button.onclick=()=>{const index=Number(button.dataset.recordChoice);dialog.close();turnBook(Math.floor(index/bookPageSize()),'#record-jump',true,index)});
 grid.scrollTop=scroll;
}
function turnBook(next,focusSelector=null,reveal=false,anchor=null){
 const count=selectedRecords().length,pageSize=bookPageSize();
 if(next<0||next>=Math.ceil(count/pageSize))return;const previous=spread;spread=next;bookAnchor=anchor??next*pageSize;renderBook();
 if(next!==previous)$('.book-spread').dataset.turn=next>previous?'next':'previous';
 const index=$('#record-index'),active=index?.querySelector('[aria-pressed="true"]');
 if(index&&active){const box=index.getBoundingClientRect(),item=active.getBoundingClientRect();if(item.left<box.left)index.scrollLeft+=item.left-box.left-8;else if(item.right>box.right)index.scrollLeft+=item.right-box.right+8}
 if(focusSelector){const control=$(focusSelector);(control&&!control.disabled?control:$('.book-pagination')).focus({preventScroll:true})}
 if(reveal)$('.book-spread').scrollIntoView({block:'start',behavior:'instant'});
}
function noMatchingPage(){return`<div class="book-page blank-page no-matching-page"><svg class="ui-icon" aria-hidden="true"><use href="#i-search"/></svg><h2>${html(config.tr('No results'))}</h2><button class="secondary" id="book-reset-search">${html(text('all'))}</button></div>`}
function emptyPage(first){return first?`<div class="book-page blank-page"><div class="engraved-leaf" aria-hidden="true"><svg viewBox="0 0 160 220"><path d="M72 205Q67 115 101 20M80 157Q16 159 26 111Q71 107 80 157ZM82 135Q141 136 143 80Q98 86 82 135ZM87 106Q39 103 45 64Q84 66 87 106ZM95 75Q135 69 128 36Q101 41 95 75ZM101 42Q75 33 89 10Q109 20 101 42"/></svg></div><span class="folio">01</span><h2>${html(text('empty'))}</h2><p>${html(text('emptyHint'))}</p><button class="primary" data-open-upload>＋ ${html(text('add'))}</button></div>`:`<div class="book-page blank-page companion-page"><span class="page-ornament" aria-hidden="true">✧</span><p>${html(text('fieldNotes'))}</p><div class="notebook-lines" aria-hidden="true"></div><span class="folio">${String(spread*2+2).padStart(2,'0')}</span></div>`}
export function observationFacts(entry){
 const date=entry.observedAt,location=entry.location;if(!date&&!location)return'';
 return`<dl class="observation-facts">${date?`<div><dt>${html(text('date'))}</dt><dd><time datetime="${html(date)}">${html(displayDate(date))}</time></dd></div>`:''}${location?`<div><dt>${html(text('location'))}</dt><dd dir="auto">${html(location)}</dd></div>`:''}</dl>`;
}
function recordPage(p,index){return`<article class="book-page"><div class="page-meta"><span class="page-taxonomy"><svg class="ui-icon" aria-hidden="true"><use href="#i-${groupIcon(p.group)}"/></svg>${html(config.groupLabel(p.group))}</span><span class="plate-number">${String(index).padStart(2,'0')}</span></div><button class="mounted-photo" data-record-photo="${p.id}" aria-label="${html(config.tr('Photo'))}: ${html(p.title)}"><img src="${photo(p)}" alt="${html(p.title)}"><span class="photo-corner a" aria-hidden="true"></span><span class="photo-corner b" aria-hidden="true"></span><span class="photo-zoom-mark" aria-hidden="true"><svg class="ui-icon"><use href="#i-search"/></svg></span></button><div class="observation-label"><div class="observation-label-heading"><h2 id="record-label-${html(p.id)}" dir="auto">${highlightSearch(p.title,bookQuery)}</h2>${likeButton('private',p,'','record-label-'+p.id)}</div>${observationFacts(p)}</div>${p.description?`<p class="handwritten-note" dir="auto">${html(p.description)}</p>`:''}<div class="page-actions"><button class="text-button" data-edit="${p.id}"><svg class="ui-icon" aria-hidden="true"><use href="#i-pencil"/></svg><span>${html(text('edit'))}</span></button><button class="text-button" data-download="${p.id}"><svg class="ui-icon" aria-hidden="true"><use href="#i-download"/></svg><span>${html(text('download'))}</span></button><button class="publish-button" data-publish="${p.id}">${html(text('publish'))} ↗</button></div><span class="folio">${String(index).padStart(2,'0')}</span></article>`}
function publish(entry){
 if(!profile.nickname&&!profile.anonymous){openProfile();return}
 let dialog=$('#publish-dialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='publish-dialog';dialog.setAttribute('aria-labelledby','publish-title');dialog.addEventListener('close',()=>publishingRecord=null);document.body.append(dialog)}
 publishingRecord=entry;renderPublish();dialog.showModal();
}
function renderPublish(){
 const entry=publishingRecord,dialog=$('#publish-dialog');if(!entry||!dialog)return;
 const scroll=dialog.querySelector('.publish-content')?.scrollTop||0,focusedId=dialog.contains(document.activeElement)?document.activeElement.id:null;
 const url=newPostUrl({title:entry.title,category:categoryFor[entry.group],group:entry.group,description:entry.description,observedAt:entry.observedAt,location:entry.location,dateLabel:text('date'),locationLabel:text('location'),instruction:text('publishHint'),profile,entryId:entry.id});
 dialog.innerHTML=`<div class="dialoghead"><div class="dialog-title"><span class="dialog-mark"><svg class="ui-icon" aria-hidden="true"><use href="#i-photos"/></svg></span><h2 id="publish-title">${html(text('publish'))}</h2></div><button id="publish-close" class="icon-close" aria-label="${html(config.tr('Close'))}"><svg class="ui-icon" aria-hidden="true"><use href="#i-close"/></svg></button></div><div class="publish-content"><section class="publish-specimen"><div class="publish-photo-heading"><span class="page-taxonomy"><svg class="ui-icon" aria-hidden="true"><use href="#i-${groupIcon(entry.group)}"/></svg>${html(config.groupLabel(entry.group))}</span><svg class="ui-icon" aria-hidden="true"><use href="#i-leaf"/></svg></div><div class="publish-photo-mount"><img src="${photo(entry)}" alt="${html(entry.title)}"><span class="photo-corner a" aria-hidden="true"></span><span class="photo-corner b" aria-hidden="true"></span></div><h3 dir="auto">${html(entry.title)}</h3>${observationFacts(entry)}${entry.description?`<p class="handwritten-note" dir="auto">${html(entry.description)}</p>`:''}</section><div class="publish-review"><button id="publish-profile" class="publish-identity" aria-label="${html(text('profile'))}"><span class="observer-avatar" aria-hidden="true">${profile.anonymous?'<svg class="ui-icon"><use href="#i-leaf"/></svg>':html(avatarInitial(owner()))}</span><span class="publish-identity-name"><small>${html(text(profile.anonymous?'anonymous':'nickname'))}</small><strong dir="auto">${html(owner())}</strong></span><svg class="ui-icon" aria-hidden="true"><use href="#i-arrow"/></svg></button><p class="publish-guidance">${html(text('publishHint'))}</p><div class="publish-privacy"><svg class="ui-icon" aria-hidden="true"><use href="#i-info"/></svg><p>${html(text('privacy'))}</p></div></div></div><div class="publish-footer"><button id="publish-download" class="publish-download"><span class="publish-step-number" aria-hidden="true">1</span><span>${html(text('download'))}</span><svg class="ui-icon" aria-hidden="true"><use href="#i-photos"/></svg></button><a id="publish-continue" class="primary" href="${html(url)}" target="_blank" rel="noopener"><span class="publish-step-number" aria-hidden="true">2</span><span>${html(config.tr('Continue on GitHub'))}</span><span aria-hidden="true">↗</span></a></div>`;
 $('#publish-close').onclick=()=>dialog.close();$('#publish-download').onclick=()=>download(photo(entry),entry.id+'.jpg');$('#publish-profile').onclick=openProfile;$('.publish-content').scrollTop=scroll;if(focusedId)document.getElementById(focusedId)?.focus({preventScroll:true});
}

function download(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.click()}
async function backup(){try{const payload=[];for(const record of records){const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(record.photo)});payload.push({...record,photo:data})}const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,profile,following:readFollowing(),entries:payload})],{type:'application/json'}));download(url,'nature-journal-'+new Date().toISOString().slice(0,10)+'.json');setTimeout(()=>URL.revokeObjectURL(url),1000)}catch{status('saveError')}}
function captureChannelOrigin(link=null){
 if(document.body.dataset.view==='library')return captureLibraryOrigin('public',link?.dataset.libraryAuthor||publicSequence[publicIndex]?.id);
 let card=link?.closest('#feed [data-post-id]'),kind='link',cover=link?.closest('[data-observer-cover]');
 if(link?.closest('#public-viewer')&&publicSource==='#feed'){card=$('#feed [data-post-id="'+publicSequence[publicIndex]?.id+'"]');kind=publicReturnKind}
 if(!link){card=[...document.querySelectorAll('#feed [data-post-id]')].find(element=>{const r=element.getBoundingClientRect();return r.bottom>150&&r.top<innerHeight});kind='photo'}
 const href=kind==='link'?link?.getAttribute('href'):null,linkClass=link?.classList.contains('comment-author')?'comment-author':'observer-link',links=card?[...card.querySelectorAll('a')].filter(a=>a.getAttribute('href')===href&&a.classList.contains(linkClass)):[];
 return{mode,postId:card?.dataset.postId,cover:cover?.dataset.observerCover,kind,href,linkClass,linkIndex:Math.max(0,links.indexOf(link)),offset:(card||cover)?.getBoundingClientRect().top||0,scroll:scrollY,commentScroll:card?.querySelector('.comment-list')?.scrollTop||0,shelfScroll:$('.channel-shelf')?.scrollLeft||0};
}
function restoreChannelOrigin(mark){
 stopOriginRestore?.();if(!mark)return;
 const controller=new AbortController();let observer,changes,timer;
 const stop=()=>{controller.abort();observer?.disconnect();changes?.disconnect();clearTimeout(timer);if(stopOriginRestore===stop)stopOriginRestore=null};stopOriginRestore=stop;
 for(const type of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(type,stop,{once:true,capture:true,passive:true,signal:controller.signal});
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(controller.signal.aborted)return;
  if(channel||mode!==mark.mode||document.body.dataset.view!=='community'){stop();return}
  const card=mark.postId?$('#feed [data-post-id="'+mark.postId+'"]'):null,cover=mark.cover?[...document.querySelectorAll('[data-observer-cover]')].find(e=>e.dataset.observerCover===mark.cover):null;let anchor=card||cover;
  let focus=cover;if(cover&&$('.channel-shelf'))$('.channel-shelf').scrollLeft=mark.shelfScroll;if(card){if(mark.kind==='link')focus=[...card.querySelectorAll('a')].filter(a=>a.getAttribute('href')===mark.href&&a.classList.contains(mark.linkClass))[mark.linkIndex];else focus=card.querySelector('[data-public-'+mark.kind+']');focus||=card.querySelector('[data-public-photo]');const list=card.querySelector('.comment-list');if(list)list.scrollTop=mark.commentScroll}
  const fallback=mark.mode==='following'?$('#journal-following'):mark.mode==='mine'?$('#journal-mine'):$('#journal-discover');(focus||fallback)?.focus({preventScroll:true});
  const align=()=>{if(controller.signal.aborted)return;if(channel||mode!==mark.mode||document.body.dataset.view!=='community'){stop();return}if(!anchor?.isConnected){anchor=mark.postId?$('#feed [data-post-id="'+mark.postId+'"]'):[...document.querySelectorAll('[data-observer-cover]')].find(e=>e.dataset.observerCover===mark.cover);if(anchor&&document.activeElement===document.body){let next=mark.postId?(mark.kind==='link'?[...anchor.querySelectorAll('a')].filter(a=>a.getAttribute('href')===mark.href&&a.classList.contains(mark.linkClass))[mark.linkIndex]:anchor.querySelector('[data-public-'+mark.kind+']')):anchor;(next||anchor.querySelector('[data-public-photo]'))?.focus({preventScroll:true})}}if(anchor?.isConnected){const delta=anchor.getBoundingClientRect().top-mark.offset;if(Math.abs(delta)>1)scrollTo({top:scrollY+delta,behavior:'instant'})}};
  if(anchor){align();const region=card?$('#feed'):$('#following-shelf');observer=new ResizeObserver(align);observer.observe(region);changes=new MutationObserver(align);changes.observe(region,{childList:true});timer=setTimeout(stop,1000)}else{scrollTo({top:mark.postId||mark.cover?0:mark.scroll,behavior:'instant'});stop()}
 }));
}
function setMode(next){const returning=!!channel&&(next===channelReturn||(channelReturn==='library'&&document.body.dataset.view==='library'))?channelOrigin:null;const changed=mode!==next||channel!==null;if(changed&&!channel)config.rememberFeed();mode=next;document.body.dataset.journal=mode;channel=null;channelEpoch++;$('#channel-head').hidden=true;$('#notebook-content').hidden=mode!=='mine';$('#journal-search').hidden=mode!=='mine'||!records.length;$('#feed').hidden=mode==='mine';$('#more-posts').hidden=mode==='mine';$('#following-shelf').hidden=mode!=='following';document.querySelectorAll('[data-mode]').forEach(b=>{b.setAttribute('aria-selected',b.dataset.mode===mode);b.classList.toggle('selected',b.dataset.mode===mode)});if(changed)status('');syncJournalNavigation();renderFollowing();if(mode==='following')config.syncFollowing();config.renderFeed();if(returning){if(returning.libraryHash)restoreLibraryOrigin(returning);else restoreChannelOrigin(returning)}config.finishFeedNavigation(next,!returning,changed)}
export function renderFollowing(){
 followingShelfObserver?.disconnect();
 const focusedControl=['following-prev','following-next'].includes(document.activeElement?.id)?document.activeElement.id:null;
 const list=readFollowing(),covers=latestObserverPhotos(config.publicPosts()),scroll=$('.channel-shelf')?.scrollLeft||0,focused=$('#following-shelf').contains(document.activeElement)?document.activeElement.closest('[data-observer-cover]')?.dataset.observerCover:null;
 $('#following-shelf').innerHTML=list.length?`<div class="following-heading"><span>${html(text('following'))}</span><span>${list.length}</span><div class="following-scroll-controls" hidden>${['prev','next'].map(direction=>`<button type="button" id="following-${direction}" aria-controls="following-channel-list" aria-label="${html(text('following')+' · '+text(direction==='prev'?'previous':'next'))}"><svg class="ui-icon" aria-hidden="true"><use href="#i-arrow"/></svg></button>`).join('')}</div></div><div class="channel-shelf" id="following-channel-list">${list.map(login=>{const post=covers.get(login),name=post?.nickname||login;return`<a href="#channel/${login}" class="channel-chip" data-observer-cover="${login}" aria-label="${html(text('openChannel')+': '+name)}"><span class="subscription-cover"><span class="subscription-imprint">${html(text('volume'))}</span><span class="subscription-photo"><svg class="ui-icon" aria-hidden="true"><use href="#i-leaf"/></svg>${post?`<img src="${html(post.image)}" alt="" loading="lazy" data-cover-post="${post.id}">`:''}</span><span class="subscription-classification"><svg class="ui-icon" aria-hidden="true"><use href="#i-${post?groupIcon(post.group||post.category):'leaf'}"/></svg><span>${html(post?config.groupLabel(post.group||post.category):text('channel'))}</span></span></span><strong><bdi dir="auto">${html(name)}</bdi></strong>${name.toLowerCase()!==login.toLowerCase()?`<small dir="ltr">@${html(login)}</small>`:''}${post?`<span class="subscription-latest" dir="auto">${html(post.title)}</span>`:''}</a>`}).join('')}</div>`:`<div class="following-empty"><span class="empty-following-mark" aria-hidden="true"><svg class="ui-icon"><use href="#i-photos"/></svg></span><h3>${html(text('noFollowing'))}</h3><p>${html(text('followingHint'))}</p><button class="secondary" id="find-observers">${html(text('discover'))} →</button></div>`;
 $('#following-shelf').querySelectorAll('.subscription-photo img').forEach(img=>{const fallback=()=>img.hidden=true;img.addEventListener('error',fallback,{once:true});if(img.complete&&!img.naturalWidth)fallback()});
 if(focused&&mode==='following'&&!channel)document.querySelector('[data-observer-cover="'+focused+'"]')?.focus({preventScroll:true});
 if($('#find-observers'))$('#find-observers').onclick=()=>navigateMode('discover');$('#following-shelf').hidden=mode!=='following'||!!channel;
 const shelf=$('#following-channel-list');if(!shelf)return;
 shelf.scrollLeft=scroll;const controls=$('.following-scroll-controls'),previous=$('#following-prev'),next=$('#following-next');
 const update=()=>{const end=Math.max(0,shelf.scrollWidth-shelf.clientWidth),position=Math.min(end,Math.abs(shelf.scrollLeft));controls.hidden=end<2;previous.disabled=position<2;next.disabled=position>=end-2};
 for(const [button,direction] of [[previous,-1],[next,1]])button.onclick=()=>shelf.scrollBy({left:direction*(document.documentElement.dir==='rtl'?-1:1)*Math.max(80,shelf.clientWidth*.8),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
 shelf.addEventListener('scroll',update,{passive:true});followingShelfObserver=new ResizeObserver(update);followingShelfObserver.observe(shelf);update();
 if(focusedControl&&mode==='following'&&!channel&&!controls.hidden){const button=document.getElementById(focusedControl);if(!button.disabled)button.focus({preventScroll:true})}
}
function navigateMode(next){setMode(next);const hash=hashForMode(next);if(location.hash!==hash)location.hash=hash}
export function journalRoute(){if(!config)return;const route=routeFromHash(location.hash);if(route.channel){config.showCommunity(false);if(channel!==route.channel)openChannel(route.channel)}else setMode(route.mode);sharedPhotoReader.sync(route.photo)}
export function isMine(){return mode==='mine'&&!channel}
export function isChannel(){return !!channel}
export function isFollowing(){return mode==='following'&&!channel}
async function openChannel(login){stopOriginRestore?.();if(!channel){channelOrigin=pendingChannelOrigin||captureChannelOrigin();channelReturn=channelOrigin?.libraryHash?'library':mode}pendingChannelOrigin=null;channel=login;document.body.dataset.journal='channel';syncJournalNavigation();channelEpoch++;channelFilter='all';channelQuery='';channelSearchOpen=false;channelComposing=false;channelError=false;channelPosts=[];channelPage=1;channelMore=false;channelBusy=false;$('#notebook-content').hidden=true;$('#journal-search').hidden=true;$('#following-shelf').hidden=true;$('#feed').hidden=true;$('#more-posts').hidden=true;$('#channel-head').hidden=false;config.renderFeed();renderChannel();scrollTo({top:0,behavior:'instant'});$('#channel-back').focus({preventScroll:true});await loadChannel()}
function revealChannelGroup(){
 if(!channel||document.body.dataset.view!=='community')return;
 const rail=$('.channel-filters'),choice=rail?.querySelector('[aria-pressed="true"]');if(!choice||rail.hidden)return;
 const box=rail.getBoundingClientRect(),item=choice.getBoundingClientRect();if(!box.width)return;
 if(item.left<box.left)rail.scrollLeft+=item.left-box.left-4;else if(item.right>box.right)rail.scrollLeft+=item.right-box.right+4;
}
function renderChannel(){
 if(channelComposing)return;
 const input=$('#channel-query'),selection=input&&document.activeElement===input?[input.selectionStart,input.selectionEnd,input.selectionDirection]:null,filterScroll=$('.channel-filters')?.scrollLeft||0,filterLocale=$('.channel-filters')?.dataset.locale;
 const focusedId=$('#channel-head').contains(document.activeElement)?document.activeElement.id:null;
 const alias=channelPosts.find(p=>p.nickname)?.nickname||channel,following=readFollowing().includes(channel.toLowerCase()),counts=new Map(),number=n=>new Intl.NumberFormat(config.locale(),{minimumIntegerDigits:2}).format(n);
 for(const group of new Set(channelPosts.map(publicTaxonFilter)))counts.set(group,filterPublicPosts(channelPosts,{category:group,query:channelQuery}).length);
 const selected=filterPublicPosts(channelPosts,{category:channelFilter,query:channelQuery});
 document.title=alias+' · '+text('channel');
 const filters=[['all',filterPublicPosts(channelPosts,{query:channelQuery}).length],...counts];
 const noticeState=channelBusy?'loading':channelError?'error':!channelPosts.length?(channelMore?'idle':'empty'):!selected.length?'empty':'idle',noticeMessage=channelError?text('loadError'):!channelPosts.length?text('noPosts'):config.tr('No results');
 const notice=`<p id="channel-state" role="status" data-state="${noticeState}">${noticeState==='loading'?`<progress aria-label="${html(text('record'))}"></progress>`:noticeState==='idle'?'':`<svg class="ui-icon" aria-hidden="true"><use href="#i-${noticeState==='error'?'info':'book'}"/></svg><span>${html(noticeMessage)}</span>`}</p>`;
 const placeholders=channelBusy&&!channelPosts.length?Array.from({length:3},()=>'<div class="channel-placeholder" aria-hidden="true"><div class="channel-placeholder-photo"><svg class="ui-icon"><use href="#i-photos"/></svg></div><span class="channel-placeholder-rule"></span><span class="channel-placeholder-rule"></span><span class="channel-placeholder-rule short"></span></div>').join(''):'';
 $('#channel-head').innerHTML=`<div class="channel-navigation"><button class="text-button channel-back" id="channel-back">${document.documentElement.dir==='rtl'?'→':'←'} ${html(channelReturn==='library'?libraryText(config.locale(),'library'):text(channelReturn==='following'?'following':channelReturn==='mine'?'notebook':'discover'))}</button><div class="channel-link-tools"><span id="channel-copy-status" class="sr-only" role="status"></span><button type="button" id="channel-copy"></button></div></div><div id="channel-link-fallback" hidden><input id="channel-link-input" type="url" readonly dir="ltr"></div><header class="channel-cover"><div class="channel-emblem" aria-hidden="true">${html(avatarInitial(alias))}</div><div class="channel-identity"><span class="eyebrow">${html(text('channel'))}</span><h1><bdi dir="auto">${html(alias)}</bdi></h1><p>${alias.toLowerCase()!==channel.toLowerCase()?`<bdi class="channel-handle" dir="ltr">@${html(channel)}</bdi><span aria-hidden="true">·</span>`:''}<span>${html(text('public'))}</span></p></div><button id="channel-follow" class="${following?'secondary':'primary'}" aria-pressed="${following}"><svg class="ui-icon" aria-hidden="true"><use href="#i-${following?'check':'plus'}"/></svg><span>${html(text(following?'subscribed':'subscribe'))}</span></button></header><div class="channel-record-heading"><span>${html(text('record'))}</span><div class="public-view-options"><span id="channel-record-count">${channelPage===1?'—':number(selected.length)+(channelMore?'+':'')}</span><button type="button" id="channel-search-toggle" aria-expanded="${channelSearchOpen}" aria-controls="channel-search" aria-label="${html(channelSearchOpen?config.tr('Close'):discoveryText(config.locale(),1))}" title="${html(channelSearchOpen?config.tr('Close'):discoveryText(config.locale(),1))}" ${channelPosts.length?'':'hidden'}><svg class="ui-icon" aria-hidden="true"><use href="#i-${channelSearchOpen?'close':'search'}"/></svg></button><div class="public-layout-buttons" role="group" aria-label="${html(config.tr('Photo'))}" ${channelPosts.length?'':'hidden'}>${['grid','list'].map(layout=>`<button type="button" id="channel-${layout}-view" data-photo-layout-mode="${layout}" aria-pressed="${config.photoLayout()===layout}" aria-label="${html(photoLayoutText(config.locale(),layout))}" title="${html(photoLayoutText(config.locale(),layout))}"><svg class="ui-icon" aria-hidden="true"><use href="#i-${layout==='grid'?'grid':'photos'}"/></svg></button>`).join('')}</div></div></div>${channelSearchForm(selected.length,number)}<div class="channel-filters" data-locale="${html(config.locale())}" role="group" aria-label="${html(config.tr('Category'))}" ${channelPosts.length?'':'hidden'}>${filters.map(([group,count])=>`<button type="button" data-channel-group="${html(group)}" aria-pressed="${group===channelFilter}"><svg class="ui-icon" aria-hidden="true"><use href="#i-${groupIcon(group)}"/></svg><span>${html(group==='all'?text('all'):config.groupLabel(group))}</span><small>${number(count)}</small></button>`).join('')}</div>${channelPosts.length?'':notice}<div class="channel-grid" aria-busy="${channelBusy}">${placeholders}${selected.map(p=>`<article class="channel-entry"><button class="public-photo" data-public-photo="${p.id}" aria-label="${html(config.tr('Photo'))}: ${html(p.title)}"><img src="${html(p.image)}" loading="lazy" alt="${html(p.title)}"><span class="photo-zoom-mark" aria-hidden="true"><svg class="ui-icon"><use href="#i-search"/></svg></span></button><div class="channel-entry-top"><button type="button" class="taxonomy-heading channel-quick-taxon" data-channel-quick-group="${html(publicTaxonFilter(p))}" aria-pressed="${channelFilter===publicTaxonFilter(p)}" aria-label="${html(config.tr('Category')+' · '+config.groupLabel(p.group||p.category))}"><svg class="ui-icon" aria-hidden="true"><use href="#i-${groupIcon(p.group||p.category)}"/></svg><span>${html(config.groupLabel(p.group||p.category))}</span></button><span>${number(channelPosts.indexOf(p)+1)}</span></div><div class="channel-entry-notes"><h3 dir="auto">${highlightSearch(p.title,channelQuery)}</h3>${observationFacts(p)}${p.description?`<p dir="auto">${html(p.description)}</p>`:''}<div class="channel-actions"><button type="button" class="channel-comments" data-public-comments="${p.id}" aria-haspopup="dialog" aria-label="${html(config.tr('Show comments')+': '+p.title)}"><svg class="ui-icon" aria-hidden="true"><use href="#i-comment"/></svg><span class="channel-comments-label">${html(config.tr('Show comments'))}</span>${config.commentBadge(p)}<svg class="ui-icon channel-comments-arrow" aria-hidden="true"><use href="#i-arrow"/></svg></button>${likeButton('public',p)}</div></div></article>`).join('')}</div>${channelPosts.length?notice:''}<button class="secondary" id="channel-more" ${!channelMore&&!channelError?'hidden':''} ${channelBusy?'disabled':''}>${html(text(channelError?'retry':'more'))}</button>`;
 bindChannelLink($('#channel-head'),channel,config.locale());
 $('#channel-back').onclick=()=>{if(channelOrigin?.libraryHash)location.hash=channelOrigin.libraryHash;else navigateMode(channelReturn)};
 $('#channel-follow').onclick=()=>{followObserver(channel);$('#channel-follow')?.focus({preventScroll:true})};
 $('#channel-more').onclick=()=>loadChannel();
 $('#channel-search-toggle').onclick=()=>{channelSearchOpen=!channelSearchOpen;if(!channelSearchOpen)channelQuery='';renderChannel();$(channelSearchOpen?'#channel-query':'#channel-search-toggle').focus({preventScroll:true})};
 const applySearch=event=>{if(event.isComposing||channelComposing)return;channelQuery=$('#channel-query').value;renderChannel()};
 $('#channel-query').oninput=applySearch;
 $('#channel-query').addEventListener('compositionstart',()=>{channelComposing=true});
 $('#channel-query').addEventListener('compositionend',event=>{channelComposing=false;applySearch(event)});
 $('#channel-query').onkeydown=event=>{if(event.key==='Escape'&&!event.isComposing&&!channelComposing){event.preventDefault();channelQuery='';channelSearchOpen=false;renderChannel();$('#channel-search-toggle').focus({preventScroll:true})}};
 $('#channel-search').onsubmit=event=>{event.preventDefault();if(channelComposing)return;$('#channel-query').blur();$('.channel-grid').scrollIntoView({block:'start',behavior:'instant'})};
 $('#channel-clear').onclick=()=>{channelComposing=false;channelQuery='';renderChannel();$('#channel-query').focus({preventScroll:true})};
 $('#channel-search-reset').onclick=()=>{channelComposing=false;channelQuery='';channelFilter='all';renderChannel();revealChannelGroup();$('#channel-query').focus({preventScroll:true})};
 $('#channel-head').querySelectorAll('[data-channel-quick-group]').forEach(button=>button.onclick=()=>{channelFilter=channelFilter===button.dataset.channelQuickGroup?'all':button.dataset.channelQuickGroup;renderChannel();const choice=$('[data-channel-group][aria-pressed="true"]');choice?.focus({preventScroll:true});$('.channel-filters').scrollIntoView({block:'start',behavior:'instant'});choice?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})});
 document.querySelectorAll('[data-channel-group]').forEach(button=>button.onclick=()=>{const scroll=$('.channel-filters').scrollLeft;channelFilter=button.dataset.channelGroup;renderChannel();$('.channel-filters').scrollLeft=scroll;document.querySelector('[data-channel-group][aria-pressed="true"]').focus({preventScroll:true});revealChannelGroup()});
 bindPhotoPreviews($('.channel-grid'),{message:config.tr('Could not load photos.')});
 config.syncCommentCounts();$('.channel-filters').scrollLeft=filterScroll;if(filterLocale!==config.locale())revealChannelGroup();
 if(focusedId)document.getElementById(focusedId)?.focus({preventScroll:true});
 if(selection)$('#channel-query').setSelectionRange(...selection);
}
function channelSearchForm(count,number){
 const label=config.tr('Title')+' · '+config.tr('Description');
 return `<form id="channel-search" role="search" aria-label="${html(discoveryText(config.locale(),1))}" ${channelSearchOpen?'':'hidden'}><div class="public-search-field"><svg class="ui-icon" aria-hidden="true"><use href="#i-search"/></svg><input id="channel-query" type="search" value="${html(channelQuery)}" placeholder="${html(label)}" aria-label="${html(label)}" aria-describedby="channel-search-scope" autocomplete="off" maxlength="120"><button type="button" id="channel-clear" aria-label="${html(searchClearText(config.locale()))}" title="${html(searchClearText(config.locale()))}" ${channelQuery?'':'hidden'}><svg class="ui-icon" aria-hidden="true"><use href="#i-close"/></svg></button></div><div class="public-search-caption"><div class="public-search-context"><span id="channel-search-scope">${html(discoveryText(config.locale(),1))}</span><button type="button" id="channel-search-reset" ${channelQuery||channelFilter!=='all'?'':'hidden'}><svg class="ui-icon" aria-hidden="true"><use href="#i-refresh"/></svg><span>${html(discoveryText(config.locale(),2))}</span></button></div><span id="channel-match-count" role="status" aria-live="polite">${number(count)} / ${number(channelPosts.length)}${channelMore?'+':''}</span></div></form>`;
}
async function loadChannel(){
 if(channelBusy||!channel)return;const login=channel,epoch=channelEpoch;channelBusy=true;channelError=false;renderChannel();
 try{const result=await getPage('/issues?state=open&sort=created&direction=desc&creator='+encodeURIComponent(login),channelPage);if(epoch!==channelEpoch)return;for(const post of result.items.map(parsePost)){if(post&&!post.anonymous&&!channelPosts.some(p=>p.id===post.id))channelPosts.push(post)}channelMore=result.more;channelPage++}
 catch{if(epoch===channelEpoch)channelError=true}
 finally{if(epoch===channelEpoch){channelBusy=false;renderChannel()}}
}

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
  $('#profile-dialog').close();await loadRecords();config.syncFollowing();refreshJournal();status('saved','success');
 }catch{$('#profile-error').textContent=text('loadError')}finally{$('#journal-restore').value=''}
}

let recordLibrarySequence=null;
export function openRecordPhoto(id,sequence=null){
 recordLibrarySequence=sequence;
 viewedRecord=id;const opened=records.find(p=>p.id===id);if(opened)remember('private',opened);bookAnchor=selectedRecords().findIndex(p=>p.id===id);let dialog=$('#record-viewer');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='record-viewer';dialog.className='record-viewer';dialog.tabIndex=-1;dialog.setAttribute('aria-labelledby','record-viewer-title');document.body.append(dialog);enablePageSwipe(dialog,'.record-viewer-image',moveRecordPhoto);dialog.addEventListener('close',()=>{const id=viewedRecord;viewedRecord=null;if(recordLibrarySequence){recordLibrarySequence=null;focusLibrary('private',id)}else document.querySelector('[data-record-photo="'+id+'"]')?.focus()});dialog.addEventListener('keydown',event=>{const step=photoKeyStep(event,document.documentElement.dir==='rtl');if(step){event.preventDefault();moveRecordPhoto(step)}})}
 renderRecordPhoto();dialog.showModal();
}
function moveRecordPhoto(step){const focusedId=document.activeElement?.id;const selected=recordLibrarySequence||selectedRecords(),index=selected.findIndex(p=>p.id===viewedRecord),next=selected[index+step];if(!next)return;viewedRecord=next.id;remember('private',next);bookAnchor=index+step;spread=Math.floor(bookAnchor/bookPageSize());renderBook();renderRecordPhoto();const focusTarget=focusedId?document.getElementById(focusedId):null;(focusTarget&&!focusTarget.disabled?focusTarget:$('#record-viewer')).focus({preventScroll:true})}
function renderRecordPhoto(preservePosition=false){
 const selected=recordLibrarySequence||selectedRecords(),index=selected.findIndex(p=>p.id===viewedRecord),entry=selected[index];if(!entry)return;
 const dialog=$('#record-viewer'),scroll=preservePosition?(dialog.querySelector('.record-viewer-layout')?.scrollTop||0):0,notesScroll=preservePosition?(dialog.querySelector('.record-viewer-notes')?.scrollTop||0):0,focusId=preservePosition&&dialog.contains(document.activeElement)?document.activeElement.id:null;
 const previousPhoto=preservePosition?dialog.querySelector('.record-viewer-image>img'):null,imageWidth=previousPhoto?.naturalWidth||Number(previousPhoto?.getAttribute('width')),imageHeight=previousPhoto?.naturalHeight||Number(previousPhoto?.getAttribute('height'));
 dialog.innerHTML=`<header class="record-viewer-bar"><span>${html(text('notebook'))}</span><button id="record-viewer-close" class="icon-close" aria-label="${html(config.tr('Close'))}">×</button></header><div class="record-viewer-layout"><div class="record-viewer-image"><img src="${photo(entry)}" alt="${html(entry.title)}"></div><section class="record-viewer-notes"><span class="eyebrow taxonomy-heading"><svg class="ui-icon" aria-hidden="true"><use href="#i-${groupIcon(entry.group)}"/></svg>${html(config.groupLabel(entry.group))}</span><h2 id="record-viewer-title" dir="auto">${html(entry.title)}</h2>${observationFacts(entry)}${entry.description?`<p class="handwritten-note" dir="auto">${html(entry.description)}</p>`:''}</section></div><nav class="viewer-page-nav" aria-label="${html(text('record'))}"><button id="record-viewer-prev" aria-label="${html(text('previous'))}" ${index===0?'disabled':''}>${document.documentElement.dir==='rtl'?'→':'←'}</button><div class="library-viewer-actions"><span>${index+1} / ${selected.length}</span>${likeButton('private',entry,'record-like')}</div><button id="record-viewer-next" aria-label="${html(text('next'))}" ${index===selected.length-1?'disabled':''}>${document.documentElement.dir==='rtl'?'←':'→'}</button></nav>`;
 if(imageWidth&&imageHeight){const image=dialog.querySelector('.record-viewer-image>img');image.width=imageWidth;image.height=imageHeight}
 const notes=dialog.querySelector('.record-viewer-notes');notes.id='record-viewer-notes';notes.tabIndex=0;notes.setAttribute('aria-labelledby','record-viewer-title');dialog.querySelector('.record-viewer-layout').scrollTop=scroll;notes.scrollTop=notesScroll;if(focusId){const focus=document.getElementById(focusId);(focus&&!focus.disabled?focus:dialog).focus({preventScroll:true})}
 $('#record-viewer-close').onclick=()=>$('#record-viewer').close();$('#record-viewer-prev').onclick=()=>moveRecordPhoto(-1);$('#record-viewer-next').onclick=()=>moveRecordPhoto(1);
}

function restorePublicPhoto(id){
 const target=document.querySelector(publicSource+' [data-public-'+publicReturnKind+'="'+id+'"]'),card=target?.closest('[data-post-id],.channel-entry');
 if(!target){(isFollowing()?$('#journal-following'):$('#journal-discover'))?.focus({preventScroll:true});return}
 target.focus({preventScroll:true});if(!card)return;
 if(publicOpening?.id===id&&publicOpening.width===innerWidth&&publicOpening.height===innerHeight){scrollTo({top:scrollY+card.getBoundingClientRect().top-publicOpening.top,behavior:'instant'});return}
 const photo=card.querySelector('[data-public-photo]'),heading=card.querySelector('.post-heading,.channel-entry-notes h3'),top=Math.max($('.header')?.getBoundingClientRect().bottom||0,$('.journal-tabs')?.getBoundingClientRect().bottom||0)+12;
 const nav=$('.mobile-nav'),bottom=(nav&&getComputedStyle(nav).display!=='none'?nav.getBoundingClientRect().top:innerHeight)-12;
 const start=card.getBoundingClientRect().top,end=Math.max((heading||photo||target).getBoundingClientRect().bottom,target.getBoundingClientRect().bottom);
 const delta=end-start>bottom-top?(publicReturnKind==='comments'?target.getBoundingClientRect().bottom-bottom:(photo||target).getBoundingClientRect().top-top):start<top?start-top:end>bottom?end-bottom:0;
 if(Math.abs(delta)>1)scrollBy({top:delta,behavior:'instant'});
}
export function openPublicPhoto(post,origin,sequence=null,shared=false){
 publicSource=sequence?'#library':origin?.closest('.channel-grid')?'#channel-head':'#feed';publicReturnHash=location.hash;publicReturnKind=origin?.hasAttribute('data-public-comments')?'comments':'photo';publicOpening={id:post.id,width:innerWidth,height:innerHeight,top:origin?.closest('[data-post-id],.channel-entry')?.getBoundingClientRect().top||0};
 if(shared)publicOpening=null;
 const known=shared?[post]:sequence||(publicSource==='#channel-head'?channelPosts:config.visiblePosts()),ids=shared?[post.id]:sequence?sequence.map(p=>p.id):[...document.querySelectorAll(publicSource+' [data-public-photo]')].map(button=>Number(button.dataset.publicPhoto));
 publicSequence=[...new Set(ids)].map(id=>known.find(p=>p.id===id)).filter(Boolean);publicIndex=publicSequence.findIndex(p=>p.id===post.id);
 if(publicIndex<0){publicSequence=[post];publicIndex=0}
 let dialog=$('#public-viewer');
 if(!dialog){
  dialog=document.createElement('dialog');dialog.id='public-viewer';dialog.className='record-viewer';dialog.tabIndex=-1;dialog.setAttribute('aria-labelledby','public-viewer-title');document.body.append(dialog);
  enablePageSwipe(dialog,'.record-viewer-image',movePublicPhoto);
  dialog.addEventListener('keydown',event=>{const step=photoKeyStep(event,document.documentElement.dir==='rtl');if(step){event.preventDefault();movePublicPhoto(step)}});
  dialog.addEventListener('close',()=>{if(dialog.open)return;const sharedId=Number(dialog.dataset.sharedPhoto);delete dialog.dataset.sharedPhoto;const id=publicSequence[publicIndex]?.id;if(location.hash===publicReturnHash&&publicSource==='#library')focusLibrary('public',id);else if(location.hash===publicReturnHash)restorePublicPhoto(id);publicOpening=null;publicSequence=[];publicIndex=0;dialog.replaceChildren();if(sharedId&&routeFromHash(location.hash).photo===sharedId)location.hash='#observations'});
  dialog.addEventListener('click',event=>{if(event.target.closest('a[href^="#channel/"]'))dialog.close()});
  for(const type of ['wheel','pointerdown','keydown'])dialog.addEventListener(type,()=>dialog.querySelector('.comments')?.removeAttribute('data-reveal'),{passive:true});
 }
 if(shared)dialog.dataset.sharedPhoto=String(post.id);else delete dialog.dataset.sharedPhoto;
 remember('public',post);renderPublicPhoto();dialog.showModal();
 if(publicReturnKind==='comments')config.revealComments(dialog);
}
function movePublicPhoto(step){
 const next=publicIndex+step;if(next<0||next>=publicSequence.length)return;
 const focusedId=document.activeElement?.id;publicIndex=next;remember('public',publicSequence[publicIndex]);renderPublicPhoto();
 const target=focusedId?document.getElementById(focusedId):null;(target&&!target.disabled?target:$('#public-viewer')).focus({preventScroll:true});
}
function renderPublicPhoto(preservePosition=false){
 const post=publicSequence[publicIndex],dialog=$('#public-viewer');if(!post||!dialog)return;
 const scroll=preservePosition?(dialog.querySelector('.record-viewer-layout')?.scrollTop||0):0,notesScroll=preservePosition?(dialog.querySelector('.record-viewer-notes')?.scrollTop||0):0,focusId=preservePosition&&dialog.contains(document.activeElement)?document.activeElement.id:null;
 const commentScroll=preservePosition?(dialog.querySelector('.comment-list')?.scrollTop||0):0;
 const previousPhoto=preservePosition?dialog.querySelector('.record-viewer-image>img'):null,imageWidth=previousPhoto?.naturalWidth||Number(previousPhoto?.getAttribute('width')),imageHeight=previousPhoto?.naturalHeight||Number(previousPhoto?.getAttribute('height'));
 const number=n=>new Intl.NumberFormat(config.locale()).format(n),rtl=document.documentElement.dir==='rtl';
 dialog.innerHTML=`<header class="record-viewer-bar"><div class="viewer-observer">${authorLink(post)}${observerFollowButton(post,'public-viewer-follow')}<p id="public-follow-error" role="status"></p></div><button id="public-viewer-close" class="icon-close" aria-label="${html(config.tr('Close'))}">×</button></header><div class="record-viewer-layout"><div class="record-viewer-image"><img src="${html(post.image)}" alt="${html(post.title)}"></div><section class="record-viewer-notes"><div class="public-viewer-kicker"><span class="eyebrow taxonomy-heading"><svg class="ui-icon" aria-hidden="true"><use href="#i-${groupIcon(post.group||post.category)}"/></svg>${html(config.groupLabel(post.group||post.category))}</span><span id="public-photo-copy-status" class="sr-only" role="status"></span><button type="button" id="public-photo-copy"></button></div><div id="public-photo-link-fallback" hidden><input id="public-photo-link-input" type="url" readonly dir="ltr"></div><h2 id="public-viewer-title" dir="auto">${html(post.title)}</h2>${observationFacts(post)}${post.description?`<p class="handwritten-note" dir="auto">${html(post.description)}</p>`:''}${config.commentThread(post,'viewer')}</section></div><nav class="viewer-page-nav" aria-label="${html(text('record'))}"><button id="public-viewer-prev" aria-label="${html(text('previous'))}" ${publicIndex===0?'disabled':''}>${rtl?'→':'←'}</button><div class="public-viewer-actions">${likeButton('public',post,'public-viewer-like')}<span role="status" aria-live="polite">${number(publicIndex+1)} / ${number(publicSequence.length)}</span><button type="button" id="public-viewer-comments" aria-label="${html(config.tr('Show comments'))}" title="${html(config.tr('Show comments'))}"><svg class="ui-icon" aria-hidden="true"><use href="#i-comment"/></svg>${config.commentBadge(post)}</button></div><button id="public-viewer-next" aria-label="${html(text('next'))}" ${publicIndex===publicSequence.length-1?'disabled':''}>${rtl?'←':'→'}</button></nav>`;
 if(imageWidth&&imageHeight){const image=dialog.querySelector('.record-viewer-image>img');image.width=imageWidth;image.height=imageHeight}
 bindPhotoRetry(dialog.querySelector('.record-viewer-image'),{message:config.tr('Could not load photos.'),retry:text('retry')});
 $('#public-viewer-close').onclick=()=>dialog.close();$('#public-viewer-prev').onclick=()=>movePublicPhoto(-1);$('#public-viewer-next').onclick=()=>movePublicPhoto(1);$('#public-viewer-comments').onclick=()=>config.revealComments(dialog);
 bindCopyLink({button:$('#public-photo-copy'),field:$('#public-photo-link-input'),fallback:$('#public-photo-link-fallback'),notice:$('#public-photo-copy-status'),address:publicPhotoLink(location.href,post.id),locale:config.locale()});
 config.bindComments(dialog,'viewer');dialog.querySelector('.comment-list').scrollTop=commentScroll;
 if($('#public-viewer-follow'))$('#public-viewer-follow').onclick=()=>{if(!followObserver(post.author))$('#public-follow-error').textContent=text('saveError')};
 const notes=dialog.querySelector('.record-viewer-notes');notes.id='public-viewer-notes';notes.tabIndex=0;notes.setAttribute('aria-labelledby','public-viewer-title');dialog.querySelector('.record-viewer-layout').scrollTop=scroll;notes.scrollTop=notesScroll;if(focusId){const focus=document.getElementById(focusId);(focus&&!focus.disabled?focus:dialog).focus({preventScroll:true})}
}
