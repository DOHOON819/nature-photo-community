import test from 'node:test';
import assert from 'node:assert/strict';
import {highlightSearch,searchExcerpt} from '../search-highlight.js';
const mark=text=>'<mark class="search-hit">'+text+'</mark>';
test('search marks preserve original spelling and combine overlapping terms',()=>{
 assert.equal(highlightSearch('Gosari 고사리 관찰','gosari 고사리'),mark('Gosari')+' '+mark('고사리')+' 관찰');
 assert.equal(highlightSearch('Prunella vulgaris','prun prunella ella'),mark('Prunella')+' vulgaris');
 assert.equal(highlightSearch('새 새 새','새'),[mark('새'),mark('새'),mark('새')].join(' '));
});
test('normalized search preserves full-width letters and complete graphemes',()=>{
 assert.equal(highlightSearch('ＡＢＣ 기록','abc'),mark('ＡＢＣ')+' 기록');
 assert.equal(highlightSearch('ABC 기록','ａｂｃ'),mark('ABC')+' 기록');
 assert.equal(highlightSearch('e\u0301 잎','é'),mark('e\u0301')+' 잎');
 assert.equal(highlightSearch('👩🏽‍🔬 관찰','👩'),mark('👩🏽‍🔬')+' 관찰');
 assert.equal(highlightSearch('ΟΣ','ος'),mark('ΟΣ'));
 assert.equal(highlightSearch('İris','i'),mark('İ')+'r'+mark('i')+'s');
 assert.equal(highlightSearch('ﬃ 식물','fi'),mark('ﬃ')+' 식물');
});
test('search marks treat markup and regular-expression characters as literal text',()=>{
 assert.equal(highlightSearch('<img src=x> & (A)','<img (a)'),mark('&lt;img')+' src=x&gt; &amp; '+mark('(A)'));
 assert.equal(highlightSearch('.* [잎]','.*'),mark('.*')+' [잎]');
 assert.equal(highlightSearch('잎 <표본>','   '),'잎 &lt;표본&gt;');
 assert.equal(highlightSearch('잎 & 꽃','나무'),'잎 &amp; 꽃');
});
test('search marks retain Arabic and Japanese text without adding direction controls',()=>{
 assert.equal(highlightSearch('سرخس الغابة','الغابة'),'سرخس '+mark('الغابة'));
 assert.equal(highlightSearch('森のシダ','シダ'),'森の'+mark('シダ'));
 assert.equal(highlightSearch(null,'a'),'');
});

test('search excerpts reveal a matching note near its actual position',()=>{
 const source='앞부분 '.repeat(30)+'청나래고사리 <표본> '+'뒷부분 '.repeat(30);
 const result=searchExcerpt(source,'고사리',32);
 assert.ok(result.startsWith('…'));assert.ok(result.endsWith('…'));
 assert.ok(result.includes(mark('고사리')));assert.ok(result.includes('&lt;표본&gt;'));
 assert.ok(result.length<source.length);assert.equal(searchExcerpt(source,'없음'),'');assert.equal(searchExcerpt(source,''),'');
 assert.equal(searchExcerpt('잎의 고사리','고사리'),'잎의 '+mark('고사리'));
});
test('search excerpts keep joined emoji and long matching words intact',()=>{
 const emoji='👩🏽‍🔬',source=emoji.repeat(20)+'관찰'+emoji.repeat(20);
 const result=searchExcerpt(source,'관찰',12);
 assert.equal(result,'…'+emoji.repeat(6)+mark('관찰')+emoji.repeat(4)+'…');
 const word='가'.repeat(90);assert.equal(searchExcerpt(word,word,10),mark(word));
});
