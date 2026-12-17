import{repo,api,parsePost}from'./github.js?v=journal162';
export function sharedSearchQuery(value){
 const words=String(value||'').normalize('NFKC').match(/[\p{L}\p{N}_-]+/gu)||[];
 if(!words.length)throw Error('Empty search');
 let query='repo:'+repo+' is:issue is:open in:title,body';
 for(const word of words){const next=query+' "'+word+'"';if(next.length>256)throw Error('Search too long');query=next}
 if(query.endsWith('in:title,body'))throw Error('Search too long');
 return query;
}
export async function searchSharedPhotos(value,page=1,signal){
 const url=new URL('https://api.github.com/search/issues');url.search=new URLSearchParams({q:sharedSearchQuery(value),advanced_search:'true',per_page:'20',page:String(page),sort:'created',order:'desc'});
 const response=await fetch(url,{signal,headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2026-03-10'}});
 if(!response.ok)throw Error('GitHub '+response.status);
 const data=await response.json();if(!Array.isArray(data.items))throw Error('Invalid search response');
 const items=data.items.filter(issue=>!issue.repository_url||issue.repository_url===api).map(parsePost).filter(Boolean);
 return{items,more:page*20<Math.min(Number(data.total_count)||0,1000),incomplete:data.incomplete_results===true};
}
export class SharedPhotoSearch{
 constructor(fetcher=searchSharedPhotos){this.fetcher=fetcher;this.epoch=0;this.clear()}
 clear(){this.epoch++;this.controller?.abort();this.controller=null;this.query='';this.items=[];this.page=1;this.more=false;this.busy=false;this.error=false}
 get active(){return !!this.query}
 snapshot(){return{items:this.items,more:this.more,busy:this.busy,error:this.error}}
 async search(value){const query=String(value||'').trim();if(this.busy&&query===this.query)return;this.clear();this.query=query;if(query)await this.load()}
 async load(){
  if(!this.active||this.busy)return;const epoch=this.epoch,controller=new AbortController();this.controller=controller;this.busy=true;this.error=false;
  const timer=setTimeout(()=>controller.abort(),20000);
  try{const result=await this.fetcher(this.query,this.page,controller.signal);if(epoch!==this.epoch)return;
   const merged=new Map(this.items.map(p=>[p.id,p]));for(const item of result.items)merged.set(item.id,item);this.items=[...merged.values()];
   if(result.incomplete){this.error=true;this.more=true}else{this.page++;this.more=result.more}
  }catch{if(epoch===this.epoch)this.error=true}finally{clearTimeout(timer);if(epoch===this.epoch){this.busy=false;this.controller=null}}
 }
}
