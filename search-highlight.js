const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
const normalized=value=>String(value??'').normalize('NFKC').toLowerCase();

// Match normalized search terms, but keep the original text and whole graphemes.
export function highlightSearch(value,query){
 const source=String(value??''),terms=[...new Set(normalized(query).trim().split(/\s+/u).filter(Boolean))];
 if(!source||!terms.length||!segmenter)return escape(source);
 let text='';const starts=[],ends=[];
 for(const {segment,index} of segmenter.segment(source)){
  const part=normalized(segment);text+=segment.normalize('NFKC');
  for(let i=0;i<part.length;i++){starts.push(index);ends.push(index+segment.length)}
 }
 text=text.toLowerCase();
 const ranges=[];
 for(const term of terms){let at=0;while((at=text.indexOf(term,at))!==-1){ranges.push([starts[at],ends[at+term.length-1]]);at+=term.length}}
 if(!ranges.length)return escape(source);
 ranges.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const merged=[];
 for(const range of ranges){const previous=merged[merged.length-1];if(previous&&range[0]<=previous[1])previous[1]=Math.max(previous[1],range[1]);else merged.push([...range])}
 let result='',offset=0;
 for(const [start,end] of merged){result+=escape(source.slice(offset,start))+'<mark class="search-hit">'+escape(source.slice(start,end))+'</mark>';offset=end}
 return result+escape(source.slice(offset));
}
