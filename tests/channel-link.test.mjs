import test from 'node:test';
import assert from 'node:assert/strict';
import{channelLink}from'../channel-link.js';
import{linkWords,linkText}from'../link-words.js';
import{languages}from'../languages.js';
test('channel links preserve the site path and discard unrelated URL state',()=>{
 assert.equal(channelLink('https://dohoon819.github.io/nature-photo-community/?query=private#notebook','Forest-Observer'),'https://dohoon819.github.io/nature-photo-community/#channel/forest-observer');
 assert.equal(channelLink('https://user:example@example.test/site/index.html?session=example#search','observer'),'https://example.test/site/index.html#channel/observer');
 for(const login of ['',null,'../other','name/other','-name','name-'])assert.throws(()=>channelLink('https://example.test/',login));
 assert.throws(()=>channelLink('javascript:alert(1)','observer'));
});
test('copy-link labels and confirmation are available in all fifty languages',()=>{
 assert.deepEqual(Object.keys(linkWords).sort(),languages.map(([locale])=>locale).sort());
 for(const[locale]of languages){assert.ok(linkText(locale).trim());assert.ok(linkText(locale,true).trim());assert.notEqual(linkText(locale),linkText(locale,true))}
 assert.equal(linkText('ko'),'링크 복사');assert.equal(linkText('ja'),'リンクをコピー');assert.equal(linkText('unknown'),'Copy link');
});
