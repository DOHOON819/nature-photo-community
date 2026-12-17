import{api,parsePost}from'./github.js?v=journal162';
export const validPhotoId=id=>Number.isSafeInteger(id)&&id>0;
export function publicPhotoLink(base,id){
 if(!validPhotoId(id))throw new TypeError('Invalid photo');const url=new URL(base);if(!['https:','http:'].includes(url.protocol))throw new TypeError('Invalid site URL');url.username='';url.password='';url.search='';url.hash='photo/'+id;return url.href;
}
export async function getSharedPhoto(id,{signal,fresh=false}={}){
 if(!validPhotoId(id))throw new TypeError('Invalid photo');
 const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,20000);if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 try{
  controller.signal.throwIfAborted();const response=await fetch(api+'/issues/'+id,{signal:controller.signal,headers:{Accept:'application/vnd.github+json'},cache:fresh?'no-cache':'default'});
  if(!response.ok)throw Error('GitHub '+response.status);const issue=await response.json();controller.signal.throwIfAborted();
  const post=issue&&issue.number===id&&issue.state==='open'?parsePost(issue):null;if(!post)throw Error('Unavailable photo');return post;
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
