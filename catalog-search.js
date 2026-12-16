const overviewOrder=['flowering','mammals','fungi','conifers','reptiles','ferns','birds','mosses','amphibians','fish','insects','arachnids','molluscs'];
const normalized=value=>String(value||'').normalize('NFKC').toLowerCase();

export function searchCatalog(catalog,names,{kingdom='All',group='all',query=''}={}){
 const terms=normalized(query).trim().split(/\s+/u).filter(Boolean);
 const matches=catalog.filter(photo=>{
  if(kingdom!=='All'&&photo.kingdom!==kingdom)return false;
  if(group!=='all'&&photo.group!==group)return false;
  const text=normalized([photo.commonName,photo.englishName,photo.scientificName,...Object.values(names[photo.id]||{})].join(' '));
  return terms.every(term=>text.includes(term));
 });
 if(group!=='all')return matches;
 const buckets=new Map();for(const photo of matches){if(!buckets.has(photo.group))buckets.set(photo.group,[]);buckets.get(photo.group).push(photo)}
 const order=[...overviewOrder.filter(key=>buckets.has(key)),...[...buckets.keys()].filter(key=>!overviewOrder.includes(key))],result=[];
 const longest=Math.max(0,...[...buckets.values()].map(items=>items.length));
 for(let index=0;index<longest;index++)for(const key of order){const photo=buckets.get(key)[index];if(photo)result.push(photo)}
 return result;
}
