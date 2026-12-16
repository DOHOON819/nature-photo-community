import test from 'node:test';
import assert from 'node:assert/strict';
import{createLibraryDayFormatter}from'../library-dates.js';
import{languages}from'../languages.js';
test('library days follow local midnight instead of the UTC date',()=>{
 const instant=Date.parse('2026-12-16T15:01:00Z');
 assert.equal(createLibraryDayFormatter('ko','Asia/Seoul')(instant).key,'2026-12-17');
 assert.equal(createLibraryDayFormatter('en','America/Los_Angeles')(instant).key,'2026-12-16');
 assert.equal(createLibraryDayFormatter('en','Asia/Kathmandu')(Date.parse('2026-12-16T18:20:00Z')).key,'2026-12-17');
});
test('day headings remain consistent across daylight saving transitions and invalid dates are omitted',()=>{
 const format=createLibraryDayFormatter('en','America/New_York');
 assert.equal(format(Date.parse('2026-11-01T05:30:00Z')).key,format(Date.parse('2026-11-01T06:30:00Z')).key);
 for(const value of [0,-1,NaN,Infinity,1e20,undefined,'today'])assert.equal(format(value),null);
});
test('all 50 locales receive a formatted date and a stable Gregorian grouping key',()=>{
 const instant=Date.parse('2026-12-16T12:00:00Z');
 for(const[locale]of languages){const day=createLibraryDayFormatter(locale,'Asia/Seoul')(instant);assert.equal(day.key,'2026-12-16');assert.equal(day.label,new Intl.DateTimeFormat(locale,{dateStyle:'long',timeZone:'Asia/Seoul'}).format(instant))}
 assert.match(createLibraryDayFormatter('ko','Asia/Seoul')(instant).label,/2026년 12월 16일/);
 assert.match(createLibraryDayFormatter('ja','Asia/Tokyo')(instant).label,/2026年12月16日/);
});
