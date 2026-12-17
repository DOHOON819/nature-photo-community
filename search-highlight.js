const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
const normalized=value=>String(value??'').normalize('NFKC').toLowerCase();

// Match normalized search terms, but keep the original text and whole graphemes.
function matchingRanges(source,query){
 const terms=[...new Set(normalized(query).trim().split(/\s+/u).filter(Boolean))];
 if(!source||!terms.length||!segmenter)return [];
 let text='';const starts=[],ends=[];
 for(const {segment,index} of segmenter.segment(source)){
  const part=normalized(segment);text+=segment.normalize('NFKC');
  for(let i=0;i<part.length;i++){starts.push(index);ends.push(index+segment.length)}
 }
 text=text.toLowerCase();
 const ranges=[];
 for(const term of terms){let at=0;while((at=text.indexOf(term,at))!==-1){ranges.push([starts[at],ends[at+term.length-1]]);at+=term.length}}
 if(!ranges.length)return [];
 ranges.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const merged=[];
 for(const range of ranges){const previous=merged[merged.length-1];if(previous&&range[0]<=previous[1])previous[1]=Math.max(previous[1],range[1]);else merged.push([...range])}
 return merged;
}
function renderMatches(source,ranges,from=0,to=source.length){
 let result='',offset=from;
 for(const range of ranges){
  const start=Math.max(from,range[0]),end=Math.min(to,range[1]);if(start>=end)continue;
  result+=escape(source.slice(offset,start))+'<mark class="search-hit">'+escape(source.slice(start,end))+'</mark>';offset=end;
 }
 return result+escape(source.slice(offset,to));
}
export function highlightSearch(value,query){
 const source=String(value??'');return renderMatches(source,matchingRanges(source,query));
}
export function searchExcerpt(value,query,maxLength=64){
 const source=String(value??''),ranges=matchingRanges(source,query);if(!ranges.length)return '';
 const segments=[...segmenter.segment(source)],hit=segments.findIndex(p=>p.index+p.segment.length>ranges[0][0]);
 const start=Math.max(0,hit-6),length=Math.max(1,Math.floor(Number(maxLength)||64));
 let end=Math.min(segments.length,start+length);
 while(end<segments.length&&segments[end].index<ranges[0][1])end++;
 const from=segments[start].index,to=segments[end]?.index??source.length;
 return(from?'…':'')+renderMatches(source,ranges,from,to)+(to<source.length?'…':'');
}
