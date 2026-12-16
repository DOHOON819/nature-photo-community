import{test}from'node:test';
import assert from'node:assert/strict';
import{FollowingFeed,latestObserverPhotos}from'../following-feed.js';
const post=(id,author,extra={})=>({id,author,createdAt:'2026-12-01T00:00:00Z',anonymous:false,...extra});
test('observer covers use the newest loaded public record, independent of source order',()=>{
 const covers=latestObserverPhotos([post(20,'Gardener'),post(5,'gardener',{createdAt:'2026-12-03T00:00:00Z'}),post(6,'BIRDER'),post(7,'birder'),post(99,'gardener',{anonymous:true,createdAt:'2026-12-05T00:00:00Z'}),post(100,'invalid/login')]);
 assert.equal(covers.get('gardener').id,5);assert.equal(covers.get('birder').id,7);assert.equal(covers.size,2);
});
test('observer covers use the latest cached copy and omit a record changed to anonymous',()=>{
 const covers=latestObserverPhotos([post(2,'gardener',{title:'Earlier title'}),post(1,'gardener'),post(2,'gardener',{title:'Updated title'})]);assert.equal(covers.get('gardener').title,'Updated title');
 assert.equal(latestObserverPhotos([post(2,'gardener'),post(1,'gardener'),post(2,'gardener',{anonymous:true})]).get('gardener').id,1);
});
test('following reads a channel directly, including records outside the global first page',async()=>{
 const calls=[];const feed=new FollowingFeed(async(path,page)=>{calls.push({path,page});return{items:[post(2,'gardener'),post(3,'gardener',{anonymous:true}),post(4,'someone-else')],more:false}},p=>p);
 feed.sync(['Gardener']);await feed.load();assert.match(calls[0].path,/creator=gardener$/);assert.deepEqual(feed.snapshot().items.map(p=>p.id),[2]);assert.equal(feed.snapshot().more,false);
});
test('per-channel pagination merges records without duplicating previous pages',async()=>{
 const feed=new FollowingFeed(async(path,page)=>({items:page===1?[post(2,'gardener')]:[post(2,'gardener'),post(1,'gardener')],more:page===1}),p=>p);
 feed.sync(['gardener']);await feed.load();await feed.load();assert.deepEqual(feed.snapshot().items.map(p=>p.id),[2,1]);assert.equal(feed.snapshot().more,false);
});
test('failed channels retry the same page without dropping successfully loaded photos',async()=>{
 const calls=[];let fail=true;const feed=new FollowingFeed(async(path,page)=>{const login=new URL('https://example.test'+path).searchParams.get('creator');calls.push([login,page]);if(login==='b'&&fail)throw Error('offline');return{items:[post(login==='a'?1:2,login)],more:false}},p=>p);
 feed.sync(['a','b']);await feed.load();assert.equal(feed.snapshot().error,true);assert.equal(feed.snapshot().items.length,1);fail=false;await feed.load();assert.equal(feed.snapshot().error,false);assert.deepEqual(calls,[['a',1],['b',1],['b',1]]);assert.equal(feed.snapshot().items.length,2);
});
test('unsubscribe discards an in-flight response and loads at most four channels per batch',async()=>{
 let release;const wait=new Promise(resolve=>release=resolve);let requests=0;const feed=new FollowingFeed(async(path)=>{requests++;await wait;const login=new URL('https://example.test'+path).searchParams.get('creator');return{items:[post(login.charCodeAt(0),login)],more:false}},p=>p);
 feed.sync(['a','b','c','d','e']);const pending=feed.load();assert.equal(requests,4);feed.sync(['b','c','d','e']);release();await pending;assert.ok(feed.snapshot().items.every(p=>p.author!=='a'));assert.equal(feed.snapshot().unloaded,true);await feed.load();assert.equal(requests,5);assert.equal(feed.snapshot().items.length,4);
});
test('refresh keeps previous photos on an error and replaces them after success',async()=>{
 let phase=0;const feed=new FollowingFeed(async()=>{if(phase===1)throw Error('offline');return{items:[post(phase===2?3:1,'gardener')],more:false}},p=>p);
 feed.sync(['gardener']);await feed.load();phase=1;await feed.refresh();assert.deepEqual(feed.snapshot().items.map(p=>p.id),[1]);assert.equal(feed.snapshot().error,true);phase=2;await feed.load();assert.deepEqual(feed.snapshot().items.map(p=>p.id),[3]);
});

test('explicit following refresh bypasses cached responses, including retries',async()=>{
 let fail=false;const fresh=[];const feed=new FollowingFeed(async(path,page,revalidate)=>{fresh.push(revalidate);if(fail)throw Error('offline');return{items:[post(page,'gardener')],more:true}},p=>p);
 feed.sync(['gardener']);await feed.load();fail=true;await feed.refresh();fail=false;await feed.load();await feed.load();assert.deepEqual(fresh,[false,true,true,false]);
});
