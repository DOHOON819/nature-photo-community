import test from 'node:test';
import assert from 'node:assert/strict';
import {languages} from '../languages.js';
import {searchClearWords,searchClearText} from '../search-clear-words.js';
test('clearing a query has a specific label in all supported interface languages',()=>{
 assert.deepEqual(Object.keys(searchClearWords).sort(),languages.map(([locale])=>locale).sort());
 for(const [locale] of languages)assert.ok(searchClearText(locale).trim());
 assert.equal(searchClearText('ko'),'검색어 지우기');assert.equal(searchClearText('ja'),'検索語をクリア');assert.equal(searchClearText('en'),'Clear search');
});
