import{test}from'node:test';
import assert from'node:assert/strict';
import{routeFromHash,hashForMode,guideHash}from'../journal-route.js';
import{groupDefs}from'../taxonomy.js';
test('journal tabs restore their selected view from a URL',()=>{
 for(const mode of ['mine','discover','following'])assert.equal(routeFromHash(hashForMode(mode)).mode,mode);
 assert.equal(routeFromHash('#guide').view,'guide');
 assert.equal(routeFromHash('#notebook').mode,'mine');
 assert.equal(routeFromHash('#community').mode,'discover');
 assert.equal(routeFromHash('').mode,'discover');
 assert.equal(routeFromHash('#unknown').mode,'discover');
});
test('only valid author logins become channel routes',()=>{
 assert.equal(routeFromHash('#channel/DOHOON819').channel,'DOHOON819');
 for(const hash of ['#channel/%broken','#channel/../../other','#channel/%3Cscript%3E','#unknown'])assert.equal(routeFromHash(hash).channel,null);
});
test('reference guide links retain every subgroup and whole-kingdom selection',()=>{
 for(const [group,kingdom] of groupDefs){const route=routeFromHash(guideHash(kingdom,group));assert.equal(route.view,'guide');assert.deepEqual(route.guide,{kingdom,group})}
 for(const kingdom of ['All','Plants','Animals','Fungi'])assert.deepEqual(routeFromHash(guideHash(kingdom,'all')).guide,{kingdom,group:'all'});
 assert.deepEqual(routeFromHash('#guide').guide,{kingdom:'All',group:'all'});
 for(const hash of ['#guide/%broken','#guide/../../other','#guide/%3Cscript%3E','#guide/unknown']){const route=routeFromHash(hash);assert.equal(route.view,'guide');assert.equal(route.guide,null)}
});
