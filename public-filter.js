import {groupDefs} from './taxonomy.js?v=journal80';

const legacyGroups={Insects:'insects',Amphibians:'amphibians',Mammals:'mammals',Reptiles:'reptiles',Birds:'birds',Fish:'fish',Fungi:'fungi'};
export function classifyPost(post){
 const group=groupDefs.some(([id])=>id===post.group)?post.group:legacyGroups[post.category]||null;
 const kingdom=groupDefs.find(([id])=>id===group)?.[1]||(['Plants','Fungi'].includes(post.category)?post.category:'Other');
 return {group,kingdom};
}
// Fungi has one public menu option; other supported subgroups have their own.
export function publicTaxonFilter(post){const{group,kingdom}=classifyPost(post);return group&&group!=='fungi'?group:kingdom}
const normalized=value=>String(value||'').normalize('NFKC').toLowerCase();
export function filterPublicPosts(posts,{category='all',query=''}={}){
 const terms=normalized(query).trim().split(/\s+/u).filter(Boolean);
 return posts.filter(post=>{
  const taxon=classifyPost(post);
  if(category!=='all'&&category!==taxon.group&&category!==taxon.kingdom)return false;
  const visibleAuthor=post.anonymous?'':[post.nickname,post.author].join(' ');
  const haystack=normalized([post.title,post.description,post.observedAt,post.location,visibleAuthor].join(' '));
  return terms.every(term=>haystack.includes(term));
 });
}
