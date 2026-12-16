import test from 'node:test';
import assert from 'node:assert/strict';
import{languages}from'../languages.js';
import{feedRefreshWords}from'../feed-refresh-words.js';
test('photo refresh has a label in each of the 50 supported languages',()=>{for(const[locale]of languages)assert.ok(feedRefreshWords[locale]?.trim(),locale);assert.equal(feedRefreshWords.ko,'사진 새로고침');assert.equal(feedRefreshWords.ja,'写真を更新')});
