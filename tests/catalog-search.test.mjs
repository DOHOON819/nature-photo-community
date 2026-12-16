import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {searchCatalog} from '../catalog-search.js';
const catalog=JSON.parse(await readFile(new URL('../catalog.json',import.meta.url)));
const names=JSON.parse(await readFile(new URL('../species-names.json',import.meta.url)));

test('whole-guide browsing shows plants, animals and fungi without dropping any species',()=>{
 const all=searchCatalog(catalog,names);
 assert.equal(all.length,975);assert.equal(new Set(all.map(p=>p.id)).size,975);
 assert.deepEqual(all.slice(0,3).map(p=>p.kingdom),['Plants','Animals','Fungi']);
 assert.equal(new Set(all.slice(0,13).map(p=>p.group)).size,13);
 assert.equal(searchCatalog(catalog,names,{kingdom:'Plants'}).length,300);
 assert.equal(searchCatalog(catalog,names,{kingdom:'Animals'}).length,600);
 assert.deepEqual(searchCatalog(catalog,names,{kingdom:'Plants',group:'ferns'}),catalog.filter(p=>p.group==='ferns'));
});
test('whole-guide search supports verified Korean names and normalized scientific names',()=>{
 const fern=catalog.find(p=>p.scientificName==='Matteuccia struthiopteris');
 assert.deepEqual(searchCatalog(catalog,names,{query:'청나래고사리'.normalize('NFD')}).map(p=>p.id),[fern.id]);
 assert.deepEqual(searchCatalog(catalog,names,{query:'ＳＴＲＵＴＨＩＯＰＴＥＲＩＳ  matteuccia'}).map(p=>p.id),[fern.id]);
 assert.equal(searchCatalog(catalog,names,{kingdom:'Animals',query:'청나래고사리'}).length,0);
 assert.equal(searchCatalog(catalog,names,{query:'not a real species 123456'}).length,0);
});
