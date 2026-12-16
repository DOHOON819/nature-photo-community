// Recover an individual attachment without reloading its surrounding collection.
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
  if(!photo.naturalWidth)return;pending=false;photo.hidden=false;
  if(panel){if(panel.contains(document.activeElement)){stage.tabIndex=-1;stage.focus({preventScroll:true})}panel.remove();panel=null}
 });
 if(photo.complete&&!photo.naturalWidth)failed();
}
