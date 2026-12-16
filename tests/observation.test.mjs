import {filterPublicPosts} from '../public-filter.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeObservation,encodeObservation,decodeObservation} from '../observation.js';
import {newPostUrl,parsePost} from '../github.js';
import {normalizeSaved} from '../library-store.js';
const image='https://github.com/user-attachments/assets/fixture';
test('public observation fields round trip separately from optional description',()=>{
 for(const description of ['', '잎이 말려 있었어요']){
  const url=new URL(newPostUrl({title:'고사리',category:'Plants',group:'ferns',description,instruction:'사진 첨부',observedAt:'2024-02-29',location:'숲 입구 / 森',dateLabel:'관찰 날짜',locationLabel:'장소'}));
  const body=url.searchParams.get('body'),post=parsePost({number:1,title:'고사리',user:{login:'observer'},body:body+'\n![photo]('+image+')'});
  assert.equal(filterPublicPosts([post],{query:'森 2024-02-29'}).length,1);assert.equal(post.description,description);assert.equal(post.observedAt,'2024-02-29');assert.equal(post.location,'숲 입구 / 森');assert.match(body,/관찰 날짜: 2024-02-29/);assert.match(body,/장소: 숲 입구/);
  const saved=normalizeSaved({kind:'public',key:'public:1',id:1,viewedAt:100,likedAt:200,post});assert.equal(saved.post.location,post.location);assert.equal(saved.post.observedAt,post.observedAt);
 }
});
test('observation metadata rejects invalid dates and malformed or future payloads',()=>{
 for(const observedAt of ['2025-02-29','2026-04-31','2026-13-01','2026-00-01','0000-01-01','2026-1-1','2026-12-17T00:00:00Z',{},null])assert.equal(normalizeObservation({observedAt}).observedAt,'');
 for(const body of ['', '<!-- nature-observation:% -->','<!-- nature-observation:null -->', '<!-- nature-observation:'+encodeURIComponent(JSON.stringify({v:2,observedAt:'2026-12-17',location:'secret'}))+' -->'])assert.deepEqual(decodeObservation(body),{observedAt:'',location:''});
 const location='日本の森 <!-- description:end -->\n서울';assert.equal(decodeObservation(encodeObservation({location})).location,location.replace('\n',' '));assert.equal(normalizeObservation({location:'x'.repeat(120)}).location.length,100);
});
test('legacy public captions are preserved without inventing observation fields',()=>{
 const description='메모\n2026-12-17\n숲';const post=parsePost({number:1,body:'<!-- nature-photo:Plants --><!-- description:start -->'+description+'<!-- description:end -->![photo]('+image+')'});
 assert.equal(filterPublicPosts([post],{query:'숲 2026-12-17'}).length,1);assert.equal(post.description,description);assert.equal(post.observedAt,'');assert.equal(post.location,'');
});
