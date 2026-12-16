import{getSharedPhoto}from'./photo-link.js?v=journal119';
export function createSharedPhotoReader({open,closePhoto,tr,text}){
 let active=null,epoch=0,controller,dialog,error=false,busy=false;
 function ensure(){
  if(dialog)return;dialog=document.createElement('dialog');dialog.id='shared-photo-state';dialog.setAttribute('aria-labelledby','shared-photo-heading');
  dialog.innerHTML='<header><h2 id="shared-photo-heading"></h2><button type="button" id="shared-photo-close">×</button></header><div class="shared-photo-body"><div id="shared-photo-progress" role="progressbar"><span aria-hidden="true"></span></div><p id="shared-photo-message" role="status"></p><button type="button" class="secondary" id="shared-photo-retry"></button></div>';
  document.body.append(dialog);dialog.querySelector('#shared-photo-close').onclick=()=>{location.hash='#observations'};dialog.querySelector('#shared-photo-retry').onclick=()=>load(true);dialog.addEventListener('cancel',event=>{event.preventDefault();location.hash='#observations'});
 }
 function refresh(){
  if(!dialog)return;dialog.querySelector('#shared-photo-heading').textContent=tr('Photo');dialog.querySelector('#shared-photo-close').setAttribute('aria-label',tr('Close'));const progress=dialog.querySelector('#shared-photo-progress');progress.hidden=!busy;progress.setAttribute('aria-label',tr('Photo'));dialog.querySelector('#shared-photo-message').textContent=error?text('loadError'):'';const retry=dialog.querySelector('#shared-photo-retry');retry.textContent=text('retry');retry.hidden=!error;dialog.setAttribute('aria-busy',String(busy));
 }
 async function load(fresh=false){
  controller?.abort();const token=++epoch,id=active;controller=new AbortController();busy=true;error=false;ensure();refresh();if(!dialog.open)dialog.showModal();
  try{const post=await getSharedPhoto(id,{signal:controller.signal,fresh});if(token!==epoch||active!==id)return;busy=false;dialog.close();open(post,id)}catch{if(token!==epoch||active!==id)return;busy=false;error=true;refresh()}finally{if(token===epoch)controller=null}
 }
 function sync(id){
  id=id||null;if(id===active)return;controller?.abort();controller=null;epoch++;if(dialog?.open)dialog.close();closePhoto();active=id;busy=false;error=false;if(id)load();
 }
 return{sync,refresh};
}
