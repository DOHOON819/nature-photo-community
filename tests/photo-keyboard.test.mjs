import test from 'node:test';
import assert from 'node:assert/strict';
import{photoKeyStep}from '../photo-keyboard.js';

test('photo arrows follow reading direction',()=>{
 for(const rtl of [false,true]){
  assert.equal(photoKeyStep({key:'ArrowRight'},rtl),rtl?-1:1);
  assert.equal(photoKeyStep({key:'ArrowLeft'},rtl),rtl?1:-1);
  assert.equal(photoKeyStep({key:'ArrowDown'},rtl),0);
 }
});
test('photo arrows leave browser shortcuts, text selection and composition alone',()=>{
 for(const flag of ['defaultPrevented','isComposing','altKey','ctrlKey','metaKey','shiftKey'])
  for(const key of ['ArrowLeft','ArrowRight'])assert.equal(photoKeyStep({key,[flag]:true}),0,flag);
 assert.equal(photoKeyStep({key:'ArrowRight',keyCode:229}),0);
});
test('photo arrows do not leave editable controls or comments',()=>{
 for(const selector of ['input','textarea','select','[role="textbox"]','[role="combobox"]','.comments']){
  const target={closest:selectors=>selectors.split(',').includes(selector)?{}:null};
  assert.equal(photoKeyStep({key:'ArrowRight',target}),0,selector);
 }
 assert.equal(photoKeyStep({key:'ArrowLeft',target:{isContentEditable:true}}),0);
 assert.equal(photoKeyStep({key:'ArrowLeft',target:{closest:()=>null}}),-1);
});
