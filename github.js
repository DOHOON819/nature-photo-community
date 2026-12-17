import{normalizeObservation,encodeObservation,decodeObservation}from'./observation.js?v=journal81';
import{normalizeCommentCount}from'./comment-count.js?v=journal81';
import{decodeAuthor,encodeAuthor}from'./identity.js?v=journal162';
export const repo='DOHOON819/nature-photo-community';
export const base='https://github.com/'+repo;
export const api='https://api.github.com/repos/'+repo;
export const categories=['Plants','Fungi','Insects','Amphibians','Mammals','Reptiles','Birds','Fish','Other'];
export function imageUrl(body){
 const markdown=[...String(body||'').matchAll(/!\[[^\]]*\]\((https:\/\/[^\s)]+)(?:\s+"[^"]*")?\)/g)].map(m=>m[1]);
 const html=[...String(body||'').matchAll(/<img\b[^>]*\bsrc=["'](https:\/\/[^"']+)["'][^>]*>/gi)].map(m=>m[1]);
 for(const candidate of [...markdown,...html]){try{const u=new URL(candidate);if(u.protocol==='https:'&&!u.username&&!u.password&&((u.hostname==='github.com'&&u.pathname.startsWith('/user-attachments/assets/'))||u.hostname.endsWith('.githubusercontent.com')))return u.href}catch{}}
 return null;
}
export function parsePost(issue){
 if(issue.pull_request||!Number.isSafeInteger(issue.number))return null;
 const body=String(issue.body||''),marker=body.match(/<!-- nature-photo:([A-Za-z]+) -->/),image=imageUrl(body);
 if(!marker||!categories.includes(marker[1])||!image)return null;
 const description=(body.match(/<!-- description:start -->([\s\S]*?)<!-- description:end -->/)||[])[1]||'';
 const identity=decodeAuthor(body);
 return{id:issue.number,title:String(issue.title||''),author:issue.user?.login||'',nickname:identity?.nickname||'',anonymous:identity?.anonymous||false,entryId:identity?.entryId||null,createdAt:issue.created_at||'',commentsCount:normalizeCommentCount(issue.comments),category:marker[1],group:(body.match(/<!-- nature-group:([a-z]+) -->/)||[])[1]||null,image,description:description.trim(),url:base+'/issues/'+issue.number,...decodeObservation(body)};
}
export function newPostUrl({title,category,description,instruction,group,profile,entryId,observedAt,location,dateLabel='Date',locationLabel='Location'}){
 if(!categories.includes(category))throw Error('Invalid category');
 const observation=normalizeObservation({observedAt,location}),marker=encodeObservation(observation);
 const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/[\r\n]/g,' ');
 const facts=[observation.observedAt?escape(dateLabel)+': '+observation.observedAt:'',observation.location?escape(locationLabel)+': '+escape(observation.location):''].filter(Boolean).join('\n\n');
 const url=new URL(base+'/issues/new');url.searchParams.set('title',title.trim());
 url.searchParams.set('body',`<!-- nature-photo:${category} -->\n${profile?encodeAuthor(profile,entryId)+'\n':''}${group && /^[a-z]+$/.test(group) ? `<!-- nature-group:${group} -->\n` : ''}${marker?marker+'\n':''}<!-- description:start -->\n${String(description||'').replaceAll('<!--','').replaceAll('-->','')}\n<!-- description:end -->\n\n${facts?facts+'\n\n':''}${instruction}\n\n`);return url.href;
}
export async function getPage(path,page=1,fresh=false){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
 try{
  const response=await fetch(api+path+(path.includes('?')?'&':'?')+'per_page=20&page='+page,{signal:controller.signal,headers:{Accept:'application/vnd.github+json'},cache:fresh?'no-cache':'default'});
  if(!response.ok)throw Error('GitHub '+response.status);
  return{items:await response.json(),more:/(?:^|,)\s*<[^>]+>;\s*rel="next"/.test(response.headers.get('link')||'')};
 }finally{clearTimeout(timer)}
}
