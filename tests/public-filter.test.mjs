import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterPublicPosts} from '../public-filter.js';
import {languages} from '../languages.js';
import {discoveryWords,photoLayoutWords} from '../discovery-words.js';

const posts=[
 {id:1,title:'청나래고사리',description:'계곡에서 본 잎',author:'forest-walker',nickname:'숲지기',category:'Plants',group:'ferns'},
 {id:2,title:'나비',description:'꽃 위에서',author:'garden-observer',nickname:'꽃길',category:'Insects'},
 {id:3,title:'비밀 관찰',description:'돌담',author:'hidden-author',nickname:'hidden-nickname',anonymous:true,category:'Reptiles'},
 {id:4,title:'나무',category:'Plants'},
 {id:5,title:'미분류 관찰',category:'Other',group:'not-a-group'}
];
test('public photo taxonomy includes legacy posts without inventing a subgroup',()=>{
 for(const [category,ids] of [['all',[1,2,3,4,5]],['Plants',[1,4]],['ferns',[1]],['Animals',[2,3]],['insects',[2]],['reptiles',[3]],['Other',[5]]])assert.deepEqual(filterPublicPosts(posts,{category}).map(p=>p.id),ids,category);
});
test('public search combines terms and taxonomy and does not match an anonymous identity',()=>{
 assert.deepEqual(filterPublicPosts(posts,{category:'ferns',query:'숲지기 계곡'}).map(p=>p.id),[1]);
 assert.deepEqual(filterPublicPosts(posts,{query:'ＦＯＲＥＳＴ'}).map(p=>p.id),[1]);
 assert.deepEqual(filterPublicPosts(posts,{query:'청나래'.normalize('NFD')}).map(p=>p.id),[1]);
 assert.equal(filterPublicPosts(posts,{query:'hidden'}).length,0);
 assert.deepEqual(filterPublicPosts(posts,{query:'비밀'}).map(p=>p.id),[3]);
 assert.equal(filterPublicPosts(posts,{category:'Animals',query:'고사리'}).length,0);
 assert.deepEqual(filterPublicPosts(posts,{query:'   '}),posts);
});
test('public search labels are supplied in all 50 interface languages',()=>{
 for(const [locale] of languages)assert.ok(discoveryWords[locale]?.length===3&&discoveryWords[locale].every(text=>typeof text==='string'&&text.length),locale);
 for(const [locale] of languages)assert.ok(photoLayoutWords[locale]?.length===2&&photoLayoutWords[locale].every(text=>typeof text==='string'&&text.length),locale);
});

import{publicTaxonFilter}from'../public-filter.js';
test('card taxonomy shortcuts map to available public filter options, including legacy groups',()=>{
 assert.equal(publicTaxonFilter({group:'ferns',category:'Plants'}),'ferns');assert.equal(publicTaxonFilter({category:'Plants'}),'Plants');assert.equal(publicTaxonFilter({category:'Reptiles'}),'reptiles');assert.equal(publicTaxonFilter({group:'fungi',category:'Fungi'}),'Fungi');assert.equal(publicTaxonFilter({category:'Other'}),'Other');
});
