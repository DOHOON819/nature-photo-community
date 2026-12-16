// Recover an individual attachment without reloading its surrounding collection.
// A failed preview remains the original photo-opening button, without nested controls.
export function bindPhotoPreviews(root,{message,selector='[data-public-photo]'}){
 for(const stage of root.querySelectorAll(selector)){
  const photo=stage.querySelector('img');if(!photo?.getAttribute('src'))continue;
  const label=stage.getAttribute('aria-label')||photo.alt;let panel=null;
  const failed=()=>{
   if(!stage.isConnected)return;
   stage.dataset.photoMissing='true';stage.setAttribute('aria-label',label+' · '+message);
   if(panel)return;
   panel=document.createElement('span');panel.className='photo-preview-fallback';panel.setAttribute('aria-hidden','true');
   panel.innerHTML='<svg class="ui-icon"><use href="#i-photos"/></svg><span></span>';
   panel.querySelector('span').textContent=message;(photo.closest('.photo-preview-frame')||stage).append(panel);
  };
  photo.addEventListener('error',failed);
  photo.addEventListener('load',()=>{
   if(!stage.isConnected||!photo.naturalWidth)return;
   delete stage.dataset.photoMissing;stage.setAttribute('aria-label',label);panel?.remove();panel=null;
  });
  if(photo.complete&&!photo.naturalWidth)failed();
 }
}

function refreshFailedPreviews(source){
 for(const preview of document.querySelectorAll('[data-photo-missing=true] img')){
  if(preview.src!==source)continue;
  const original=preview.getAttribute('src');preview.loading='eager';preview.removeAttribute('src');preview.src=original;
 }
}

export function bindPhotoRetry(stage,{message,retry}){
 const photo=stage.querySelector('img'),source=photo?.getAttribute('src');if(!source)return;
 let panel=null,pending=false;
 const failed=()=>{
  if(!stage.isConnected)return;
  pending=false;photo.hidden=true;
  if(!panel){
   panel=document.createElement('div');panel.className='photo-recovery';
   panel.innerHTML='<svg class="ui-icon" aria-hidden="true"><use href="#i-photos"/></svg><p role="status"></p><button type="button" class="secondary"><svg class="ui-icon" aria-hidden="true"><use href="#i-refresh"/></svg><span></span></button>';
   panel.querySelector('p').textContent=message;panel.querySelector('button span').textContent=retry;
   panel.querySelector('button').onclick=()=>{
    if(pending)return;pending=true;
    panel.setAttribute('aria-busy','true');panel.querySelector('button').setAttribute('aria-disabled','true');
    photo.removeAttribute('src');photo.src=source;
   };
   stage.append(panel);
  }
  panel.hidden=false;panel.setAttribute('aria-busy','false');panel.querySelector('button').removeAttribute('aria-disabled');
 };
 photo.addEventListener('error',failed);
 photo.addEventListener('load',()=>{
  if(!stage.isConnected||!photo.naturalWidth)return;pending=false;photo.hidden=false;
  if(panel){if(panel.contains(document.activeElement)){stage.tabIndex=-1;stage.focus({preventScroll:true})}panel.remove();panel=null}
  refreshFailedPreviews(photo.src);
 });
 if(photo.complete&&!photo.naturalWidth)failed();
}
