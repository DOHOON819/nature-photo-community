import{cleanNickname}from'./identity.js?v=journal162';
import{normalizeObservation}from'./observation.js?v=journal81';
import{normalizeCommentCount}from'./comment-count.js?v=journal81';
import{classifyPost}from'./public-filter.js?v=journal81';
export function libraryKey(kind,id){return ['catalog','public','private'].includes(kind)&&((kind==='private'&&/^[\w-]{1,100}$/.test(String(id)))||(kind!=='private'&&Number.isSafeInteger(Number(id))&&Number(id)>0))?kind+':'+id:null}
export function normalizeSaved(value){
 if(!value||typeof value!=='object'||!libraryKey(value.kind,value.id)||value.key!==libraryKey(value.kind,value.id))return null;
 const date=n=>Number.isFinite(n)&&n>0?n:0;
 const item={key:value.key,kind:value.kind,id:value.id,viewedAt:date(value.viewedAt),likedAt:date(value.likedAt)};
 if(value.kind==='public'){
  const p=value.post;if(!p||Number(p.id)!==Number(value.id)||!/^https:\/\/(github\.com|[\w.-]+\.githubusercontent\.com)\//.test(p.image||'')||!/[a-z0-9]/i.test(p.author||''))return null;
  const clip=(v,n=500)=>String(v||'').slice(0,n);
  item.post={id:Number(value.id),title:clip(p.title),description:clip(p.description,4000),image:clip(p.image,2048),author:clip(p.author,100),nickname:p.anonymous?'':cleanNickname(p.nickname),anonymous:!!p.anonymous,group:clip(p.group,40),category:clip(p.category,40),createdAt:clip(p.createdAt,50),commentsCount:normalizeCommentCount(p.commentsCount),...normalizeObservation(p),url:'https://github.com/DOHOON819/nature-photo-community/issues/'+Number(value.id)};
 }
 return item;
}
export function librarySelection(items,{mode='recent',query='',kind='all',category='all'}={}){
 const normalize=value=>String(value||'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' '),phrase=normalize(query),terms=phrase.split(' ').filter(Boolean);
 const matchesTaxonomy=p=>{if(category==='all')return true;const taxon=classifyPost(p.record||p.post||{});return category===taxon.group||category===taxon.kingdom};
 const matches=items.filter(p=>matchesTaxonomy(p)&&(mode==='all'||(mode==='liked'?p.likedAt:p.viewedAt))&&(kind==='all'||kind===p.kind)&&terms.every(term=>normalize(p.search).includes(term)));
 if(mode!=='all')return matches.sort((a,b)=>mode==='liked'?b.likedAt-a.likedAt:b.viewedAt-a.viewedAt);
 const relevance=item=>{if(!terms.length)return 0;const names=(item.names||[item.title]).filter(Boolean).map(normalize);return names.some(n=>n===phrase)?0:names.some(n=>n.startsWith(phrase))?1:names.some(n=>terms.every(term=>n.includes(term)))?2:3};
 const ranked=new Map();for(const item of matches){const score=relevance(item);if(!ranked.has(score))ranked.set(score,[]);ranked.get(score).push(item)}
 const result=[];
 for(const score of [...ranked.keys()].sort((a,b)=>a-b)){
  const bucket=ranked.get(score),order=['public','private','catalog'],queues=order.map(type=>bucket.filter(p=>p.kind===type));
  // Show shared observations early without burying either personal or reference photos.
  while(queues.some(q=>q.length))for(const queue of queues)if(queue.length)result.push(queue.shift());
 }
 return result;
}
let database;
function open(){return database||=(new Promise((resolve,reject)=>{const req=indexedDB.open('nature-observation-library',1);req.onupgradeneeded=()=>req.result.createObjectStore('items',{keyPath:'key'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})).catch(e=>{database=null;throw e})}
export async function readLibrary(){const db=await open();return new Promise((resolve,reject)=>{const req=db.transaction('items').objectStore('items').getAll();req.onsuccess=()=>resolve(req.result.map(normalizeSaved).filter(Boolean));req.onerror=()=>reject(req.error)})}
export async function writeLibrary(item){const safe=normalizeSaved(item);if(!safe)throw Error('Invalid library item');const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('items','readwrite');tx.objectStore('items').put(safe);tx.oncomplete=()=>resolve(safe);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
