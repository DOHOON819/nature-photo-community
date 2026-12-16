import test from 'node:test';
import assert from 'node:assert/strict';
import {libraryKey,normalizeSaved,librarySelection} from '../library-store.js';
import {libraryWords} from '../library-words.js';
import {languages} from '../languages.js';
import {routeFromHash} from '../journal-route.js';
test('library identities separate reference, public and private photos and reject invalid snapshots',()=>{
 assert.notEqual(libraryKey('catalog',7),libraryKey('public',7));assert.equal(libraryKey('other',7),null);assert.equal(normalizeSaved({key:null,kind:'other',id:7}),null);
 const item={key:'public:7',kind:'public',id:7,viewedAt:10,likedAt:20,post:{id:7,author:'observer',image:'https://github.com/user-attachments/assets/test',anonymous:true,nickname:'secret'}};
 assert.equal(normalizeSaved(item).post.nickname,'');assert.equal(normalizeSaved({...item,post:{...item.post,image:'javascript:alert(1)'}}),null);assert.equal(normalizeSaved({...item,post:{...item.post,id:8}}),null);
});
test('recent and liked collections have separate orders and normalized term search',()=>{
 const items=[{key:'a',kind:'catalog',viewedAt:10,likedAt:40,search:'고사리 ＦＥＲＮ'},{key:'b',kind:'public',viewedAt:30,likedAt:20,search:'고사리 사진'},{key:'c',kind:'private',viewedAt:0,likedAt:0,search:'나의 고사리'}];
 assert.deepEqual(librarySelection(items).map(p=>p.key),['b','a']);assert.deepEqual(librarySelection(items,{mode:'liked'}).map(p=>p.key),['a','b']);assert.deepEqual(librarySelection(items,{mode:'all',query:'고사리 fern'}).map(p=>p.key),['a']);assert.deepEqual(librarySelection(items,{mode:'all',kind:'private'}).map(p=>p.key),['c']);
});
test('library and search routes and all 50 language labels are available',()=>{
 for(const [locale]of languages){assert.equal(libraryWords[locale].length,9);assert.ok(libraryWords[locale].every(x=>typeof x==='string'&&x.trim()))}
 assert.equal(routeFromHash('#library').library,'recent');assert.equal(routeFromHash('#library/liked').library,'liked');assert.equal(routeFromHash('#search').library,'all');
});
