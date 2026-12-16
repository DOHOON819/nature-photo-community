import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeCommentCount,commentCountText} from '../comment-count.js';
import {parsePost} from '../github.js';
import {normalizeSaved} from '../library-store.js';
import {languages} from '../languages.js';

test('comment totals distinguish a known zero from unavailable or invalid metadata',()=>{
 const issue={number:7,title:'Fern',user:{login:'observer'},body:'<!-- nature-photo:Plants -->![photo](https://github.com/user-attachments/assets/test)'};
 for(const value of [undefined,null,'3',-1,1.5,Infinity,Number.MAX_SAFE_INTEGER+1]){assert.equal(normalizeCommentCount(value),null);assert.equal(parsePost({...issue,comments:value}).commentsCount,null)}
 for(const count of [0,3,12345]){const post=parsePost({...issue,comments:count});assert.equal(post.commentsCount,count);assert.equal(normalizeSaved({key:'public:7',kind:'public',id:7,post}).post.commentsCount,count)}
 const legacy=parsePost(issue);assert.equal(normalizeSaved({key:'public:7',kind:'public',id:7,post:legacy}).post.commentsCount,null);
});
test('loaded comment pages replace stale totals and retain their lower bound after a failure',()=>{
 assert.equal(commentCountText(null,null),null);assert.equal(commentCountText(0,null),'0');
 assert.equal(commentCountText(42,{loaded:false,error:true}),'42');
 const partial={loaded:true,items:Array(20),more:true};assert.equal(commentCountText(42,partial),'20+');assert.equal(commentCountText(null,{...partial,error:true}),'20+');
 assert.equal(commentCountText(42,{loaded:true,items:Array(23),more:false}),'23');assert.equal(commentCountText(42,{loaded:true,items:[],more:false}),'0');
});
test('comment badges format known counts in all supported languages',()=>{
 for(const [locale]of languages)assert.equal(commentCountText(12345,null,locale),new Intl.NumberFormat(locale).format(12345));
});
