import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {localizedName,photographer} from '../names.js';
import {languages,ko,dictionaries} from '../languages.js';
const catalog=JSON.parse(await readFile(new URL('../catalog.json',import.meta.url)));
const names=JSON.parse(await readFile(new URL('../species-names.json',import.meta.url)));
test('verified Korean names and Japanese names resolve for real species',()=>{
 const flower=catalog.find(p=>p.id===204321),butterfly=catalog.find(p=>p.id===49133);
 assert.deepEqual(localizedName(flower,'ko',names),{text:'피카리아',kind:'common'});
 assert.equal(localizedName(butterfly,'ko',names).text,'붉은제독나비');
 assert.equal(localizedName(butterfly,'ja',names).text,'ヨーロッパアカタテハ');
 assert.equal(Object.values(names).filter(n=>n.ko).length,334);
 for(const id of Object.keys(names))assert.ok(catalog.some(p=>String(p.id)===id));
 for(const n of Object.values(names))if(n.ko)assert.match(n.ko,/[가-힣]/);
});
test('missing translations retain a labeled scientific name, never an English translation',()=>{
 const species={id:0,scientificName:'Example species',commonName:'White beggarticks',englishName:'White beggarticks'};
 assert.deepEqual(localizedName(species,'ko',{}),{text:'Example species',kind:'scientific'});
 assert.deepEqual(localizedName(species,'ja',{}),{text:'Example species',kind:'scientific'});
});
test('photo credits keep the photographer while removing English rights boilerplate',()=>{
 assert.equal(photographer('(c) Jane Doe, some rights reserved (CC BY-SA)'),'Jane Doe');
 assert.equal(photographer('no rights reserved, uploaded by Jane Doe'),'Jane Doe');
});
test('all 50 interface locales include the Korean interface keys',()=>{
 assert.equal(languages.length,50);
 for(const [code] of languages)for(const key of Object.keys(ko))assert.ok(code==='en'?key:(code==='ko'?ko:dictionaries[code])?.[key],code+': '+key);
});
