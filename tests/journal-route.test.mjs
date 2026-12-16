import{test}from'node:test';
import assert from'node:assert/strict';
import{routeFromHash,hashForMode}from'../journal-route.js';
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
