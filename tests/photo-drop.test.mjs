import test from 'node:test';
import assert from 'node:assert/strict';
import{singlePhotoWords,singlePhotoText}from'../photo-drop-words.js';
import{languages}from'../languages.js';
test('single-photo guidance covers all fifty languages',()=>{
 assert.deepEqual(Object.keys(singlePhotoWords).sort(),languages.map(([locale])=>locale).sort());
 for(const[locale]of languages)assert.ok(singlePhotoText(locale).trim());
 assert.equal(singlePhotoText('ko'),'사진은 한 장씩 추가해 주세요.');assert.equal(singlePhotoText('ja'),'写真は1枚ずつ追加してください。');assert.equal(singlePhotoText('unknown'),singlePhotoWords.en);
});
