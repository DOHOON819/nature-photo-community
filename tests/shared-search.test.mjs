import test from 'node:test';
import assert from 'node:assert/strict';
import{sharedSearchQuery,searchSharedPhotos,SharedPhotoSearch}from'../shared-search.js';
import{sharedSearchWords}from'../shared-search-words.js';
import{languages}from'../languages.js';
import{api}from'../github.js';
test('shared search fixes repository and scope, quotes Unicode words, rejects empty or excessive queries',()=>{
 assert.equal(sharedSearchQuery('고사리 ＦＥＲＮ'),'repo:DOHOON819/nature-photo-community is:issue is:open in:title,body "고사리" "FERN"');
 assert.match(sharedSearchQuery('repo:other OR is:closed'),/"repo" "other" "OR" "is" "closed"$/);
 assert.throws(()=>sharedSearchQuery('!!'));assert.throws(()=>sharedSearchQuery('x '.repeat(120)));
 for(const[locale]of languages)assert.ok(sharedSearchWords[locale]?.trim(),locale);
});
test('GitHub search parses only valid photos, uses explicit pagination and preserves partial-result indication',async()=>{
 const old=globalThis.fetch;let requested;
 const issue={number:9,title:'fern',repository_url:api,user:{login:'leaf'},body:'<!-- nature-photo:Plants -->\n![photo](https://github.com/user-attachments/assets/mock)'};
 globalThis.fetch=async(url,options)=>{requested={url,options};return{ok:true,json:async()=>({items:[issue,{...issue,number:10,repository_url:api+'other'},{...issue,number:11,body:'ordinary issue'}],total_count:45,incomplete_results:true})}};
 try{const result=await searchSharedPhotos('fern',2);assert.deepEqual(result.items.map(p=>p.id),[9]);assert.equal(result.more,true);assert.equal(result.incomplete,true);assert.equal(requested.url.searchParams.get('page'),'2');assert.equal(requested.url.searchParams.get('per_page'),'20');assert.equal(requested.url.pathname,'/search/issues')}
 finally{globalThis.fetch=old}
});
test('search replacement and clearing invalidate late responses even if cancellation is ignored',async()=>{
 const pending=[];const feed=new SharedPhotoSearch((query,page,signal)=>new Promise(resolve=>pending.push({query,page,signal,resolve})));
 const first=feed.search('fern'),second=feed.search('moss');assert.equal(pending[0].signal.aborted,true);
 pending[1].resolve({items:[{id:2}],more:false});await second;pending[0].resolve({items:[{id:1}],more:true});await first;assert.deepEqual(feed.items,[{id:2}]);assert.equal(feed.busy,false);
 const third=feed.search('bird');feed.clear();pending[2].resolve({items:[{id:3}],more:false});await third;assert.equal(feed.active,false);assert.deepEqual(feed.items,[]);
});
test('pagination retries the same page, preserves earlier photos and deduplicates partial results',async()=>{
 const pages=[];let fail=true,partial=true;
 const feed=new SharedPhotoSearch(async(q,page)=>{pages.push(page);if(page===1)return{items:[{id:1}],more:true};if(fail){fail=false;throw Error('rate limit')};if(partial){partial=false;return{items:[{id:1,title:'updated'},{id:2}],more:true,incomplete:true}}return{items:[{id:2},{id:3}],more:false}});
 await feed.search('fern');await feed.load();assert.equal(feed.error,true);assert.deepEqual(feed.items,[{id:1}]);await feed.load();assert.equal(feed.error,true);assert.deepEqual(feed.items.map(p=>p.id),[1,2]);await feed.load();assert.deepEqual(pages,[1,2,2,2]);assert.deepEqual(feed.items.map(p=>p.id),[1,2,3]);assert.equal(feed.items[0].title,'updated');assert.equal(feed.more,false);assert.equal(feed.error,false);
});
