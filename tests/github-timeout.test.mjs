import test from 'node:test';
import assert from 'node:assert/strict';
import {getPage} from '../github.js';
function timers(t){
 const pending=new Map(),cleared=[];let id=0;
 t.mock.method(globalThis,'setTimeout',(callback,delay)=>{pending.set(++id,{callback,delay});return id});
 t.mock.method(globalThis,'clearTimeout',timer=>{cleared.push(timer);pending.delete(timer)});
 return{pending,cleared};
}
test('GitHub pages retain pagination and refresh policy and release completed timers',async t=>{
 const clock=timers(t),requests=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{requests.push({url,options});return{ok:true,json:async()=>[{number:2}],headers:new Headers({link:'<https://api.github.com/next>; rel="next"'})}});
 assert.deepEqual(await getPage('/issues?state=open',2),{items:[{number:2}],more:true});await getPage('/issues',1,true);
 assert.match(requests[0].url,/state=open&per_page=20&page=2$/);assert.equal(requests[0].options.cache,'default');assert.equal(requests[1].options.cache,'no-cache');assert.equal(requests[0].options.signal.aborted,false);assert.equal(clock.pending.size,0);assert.equal(clock.cleared.length,2);
});
test('an unresponsive page request aborts after twenty seconds and can be retried',async t=>{
 const clock=timers(t);let signal;
 t.mock.method(globalThis,'fetch',(_url,options)=>{signal=options.signal;return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))});
 const request=getPage('/issues'),rejection=assert.rejects(request,{name:'AbortError'}),timer=[...clock.pending.values()][0];assert.equal(timer.delay,20000);assert.equal(signal.aborted,false);timer.callback();await rejection;assert.equal(signal.aborted,true);assert.equal(clock.pending.size,0);
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>[],headers:new Headers()}));assert.deepEqual(await getPage('/issues'),{items:[],more:false});assert.equal(clock.pending.size,0);
});
test('the deadline includes a stalled response body and also clears on HTTP errors',async t=>{
 const clock=timers(t);let reading=false;
 t.mock.method(globalThis,'fetch',async(_url,{signal})=>({ok:true,headers:new Headers(),json:()=>{reading=true;return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))}}));
 const request=getPage('/issues/1/comments'),rejection=assert.rejects(request,{name:'AbortError'});await Promise.resolve();assert.equal(reading,true);[...clock.pending.values()][0].callback();await rejection;assert.equal(clock.pending.size,0);
 t.mock.method(globalThis,'fetch',async()=>({ok:false,status:503}));await assert.rejects(getPage('/issues'),/GitHub 503/);assert.equal(clock.pending.size,0);
});
