import{test}from'node:test';
import assert from'node:assert/strict';
import{avatarInitial}from'../avatar-initial.js';

test('observer emblems retain joined emoji, skin tone and flags',()=>{
 assert.equal(avatarInitial('👩🏽‍🔬 곤충 연구자'),'👩🏽‍🔬');
 assert.equal(avatarInitial('🇰🇷 한국의 생물'),'🇰🇷');
 assert.equal(avatarInitial('👨‍👩‍👧‍👦 가족의 도감'),'👨‍👩‍👧‍👦');
});

test('observer initials retain combining marks and normalize Korean and accents',()=>{
 assert.equal(avatarInitial('숲의 기록자'),'숲');
 assert.equal(avatarInitial('e\u0301léonore'),'é');
 assert.equal(avatarInitial('عَالم الطبيعة'),'عَ');
 assert.equal(avatarInitial('みどりの図鑑'),'み');
 assert.equal(avatarInitial('  Forest observer  '),'F');
 assert.equal(avatarInitial(''), '');
 assert.equal(avatarInitial(null), '');
});
