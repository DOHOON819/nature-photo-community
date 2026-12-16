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
test('library taxonomy combines source and text filters while retaining history and relevance order',()=>{
 const items=[
  {key:'catalog:1',kind:'catalog',title:'Fern',search:'fern',viewedAt:10,likedAt:30,record:{group:'ferns'}},
  {key:'public:2',kind:'public',title:'Forest fern',search:'forest fern',viewedAt:30,likedAt:10,record:{group:'ferns',category:'Plants'}},
  {key:'private:a',kind:'private',title:'My fern',search:'my fern',viewedAt:20,likedAt:20,record:{group:'ferns'}},
  {key:'public:3',kind:'public',title:'Old reptile',search:'old reptile',viewedAt:40,likedAt:40,record:{category:'Reptiles'}},
  {key:'public:4',kind:'public',title:'Unclassified plant',search:'plant',viewedAt:50,likedAt:0,record:{category:'Plants'}}
 ];
 assert.deepEqual(librarySelection(items,{category:'ferns'}).map(p=>p.key),['public:2','private:a','catalog:1']);
 assert.deepEqual(librarySelection(items,{mode:'liked',category:'Plants'}).map(p=>p.key),['catalog:1','private:a','public:2']);
 assert.deepEqual(librarySelection(items,{mode:'all',category:'ferns',query:'FERN'}).map(p=>p.key),['catalog:1','public:2','private:a']);
 assert.deepEqual(librarySelection(items,{category:'ferns',kind:'private'}).map(p=>p.key),['private:a']);
 assert.deepEqual(librarySelection(items,{category:'Animals'}).map(p=>p.key),['public:3']);
 assert.deepEqual(librarySelection(items,{category:'reptiles'}).map(p=>p.key),['public:3']);
 assert.deepEqual(librarySelection(items,{category:'Plants'}).map(p=>p.key),['public:4','public:2','private:a','catalog:1']);
 assert.deepEqual(librarySelection(items,{category:'Fungi'}),[]);
});
test('all-search surfaces shared photos before the reference catalogue without dropping results',()=>{
 const catalog=Array.from({length:975},(_,id)=>({key:'catalog:'+id,kind:'catalog',search:'fern',title:'Fern '+id})),shared={key:'public:1',kind:'public',search:'fern',title:'Fern observation'},privateItem={key:'private:a',kind:'private',search:'fern',title:'My fern'};
 const items=[...catalog,shared,privateItem],result=librarySelection(items,{mode:'all'});
 assert.deepEqual(result.slice(0,3).map(p=>p.key),['public:1','private:a','catalog:0']);assert.equal(result.length,977);assert.equal(new Set(result.map(p=>p.key)).size,977);assert.equal(items[0],catalog[0]);
 assert.deepEqual(librarySelection(items,{mode:'all',kind:'catalog'}).map(p=>p.key),catalog.map(p=>p.key));
});
test('exact localized names and scientific names rank ahead of descriptions; history order stays chronological',()=>{
 const items=[{key:'public:1',kind:'public',title:'숲에서',search:'숲에서 fern 사진',viewedAt:40}, {key:'catalog:1',kind:'catalog',title:'고사리',names:['고사리','ＦＥＲＮ'],search:'고사리 fern',viewedAt:10},{key:'private:a',kind:'private',title:'Fern in my garden',search:'fern in my garden',viewedAt:20}];
 assert.deepEqual(librarySelection(items,{mode:'all',query:'  fern  '}).map(p=>p.key),['catalog:1','private:a','public:1']);
 assert.deepEqual(librarySelection(items,{mode:'recent',query:'fern'}).map(p=>p.key),['public:1','private:a','catalog:1']);
});
