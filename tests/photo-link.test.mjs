import test from 'node:test';
import assert from 'node:assert/strict';
import{publicPhotoLink,getSharedPhoto}from'../photo-link.js';
import{routeFromHash}from'../journal-route.js';
const issue={number:71,state:'open',title:'Fern',user:{login:'observer'},body:'<!-- nature-photo:Plants -->![photo](https://github.com/user-attachments/assets/photo)'};
test('public photo links contain only a valid photo route',()=>{
 assert.equal(publicPhotoLink('https://user:pass@example.test/site/?query=private#notebook',71),'https://example.test/site/#photo/71');
 for(const id of [0,-1,1.5,'71',NaN,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>publicPhotoLink('https://example.test/',id));assert.throws(()=>publicPhotoLink('javascript:alert(1)',71));
 assert.equal(routeFromHash('#photo/71').photo,71);for(const hash of ['#photo/0','#photo/-1','#photo/01','#photo/1/2','#photo/%37','#photo/9007199254740992'])assert.equal(routeFromHash(hash).photo,undefined);
});
test('shared links read the requested open photo and preserve anonymous identity',async t=>{
 const requests=[];t.mock.method(globalThis,'fetch',async(url,options)=>{requests.push({url,options});return{ok:true,json:async()=>issue}});assert.equal((await getSharedPhoto(71)).id,71);await getSharedPhoto(71,{fresh:true});assert.match(requests[0].url,/\/issues\/71$/);assert.equal(requests[1].options.cache,'no-cache');
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({...issue,body:issue.body+'<!-- nature-author:'+encodeURIComponent(JSON.stringify({v:1,anonymous:true}))+' -->'})}));assert.equal((await getSharedPhoto(71)).anonymous,true);
});
test('missing, closed, unrelated and malformed issue responses are unavailable',async t=>{
 for(const data of [null,[],{...issue,number:72},{...issue,state:'closed'},{...issue,pull_request:{}},{...issue,body:'unrelated'}]){t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>data}));await assert.rejects(getSharedPhoto(71),/Unavailable/)}
 t.mock.method(globalThis,'fetch',async()=>({ok:false,status:404}));await assert.rejects(getSharedPhoto(71),/GitHub 404/);
});
test('shared photo timeouts include the response body and clean up cancellation',async t=>{
 const pending=new Map();let timer=0,signal;
 t.mock.method(globalThis,'setTimeout',(callback,delay)=>{pending.set(++timer,{callback,delay});return timer});t.mock.method(globalThis,'clearTimeout',id=>pending.delete(id));
 t.mock.method(globalThis,'fetch',async(_url,options)=>{signal=options.signal;return{ok:true,json:()=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))}});
 const request=getSharedPhoto(71),rejection=assert.rejects(request,{name:'AbortError'});await Promise.resolve();const deadline=[...pending.values()][0];assert.equal(deadline.delay,20000);deadline.callback();await rejection;assert.equal(pending.size,0);
 const controller=new AbortController(),next=getSharedPhoto(71,{signal:controller.signal}),canceled=assert.rejects(next,{name:'AbortError'});await Promise.resolve();controller.abort();await canceled;assert.equal(pending.size,0);
 const already=new AbortController();already.abort();await assert.rejects(getSharedPhoto(71,{signal:already.signal}),{name:'AbortError'});assert.equal(pending.size,0);
});
