import{validLogin}from'./identity.js?v=journal162';

// Resolve repeated cached records before choosing a channel's newest public cover.
export function latestObserverPhotos(posts){
 const unique=new Map(posts.map(post=>[post.id,post])),covers=new Map();
 for(const post of unique.values()){
  if(post.anonymous||!validLogin(post.author))continue;
  const login=post.author.toLowerCase(),current=covers.get(login),time=Date.parse(post.createdAt)||0,previous=Date.parse(current?.createdAt)||0;
  if(!current||time>previous||(time===previous&&post.id>current.id))covers.set(login,post);
 }
 return covers;
}

// Each channel has its own cursor; a busy global feed cannot hide a followed observer.
export class FollowingFeed{
 constructor(fetchPage,parsePost){this.fetchPage=fetchPage;this.parsePost=parsePost;this.channels=new Map();this.pending=null;this.sequence=0}
 sync(logins){
  const wanted=[...new Set(logins.filter(validLogin).map(login=>login.toLowerCase()))];let changed=false;
  for(const login of this.channels.keys())if(!wanted.includes(login)){this.channels.delete(login);changed=true}
  for(const login of wanted)if(!this.channels.has(login)){this.channels.set(login,{login,page:1,more:true,loaded:false,error:false,attempt:0,items:[]});changed=true}
  return changed;
 }
 snapshot(){
  const channels=[...this.channels.values()],unique=new Map();
  for(const channel of channels)for(const item of channel.items)unique.set(item.id,item);
  return{items:[...unique.values()].sort((a,b)=>(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0)||b.id-a.id),busy:!!this.pending,error:channels.some(c=>c.error),more:channels.some(c=>c.more||c.error),unloaded:channels.some(c=>!c.loaded),count:channels.length};
 }
 refresh(){if(this.pending)return this.pending;for(const channel of this.channels.values()){channel.page=1;channel.more=true;channel.loaded=false;channel.error=false;channel.fresh=true}return this.load()}
 load(){
  if(this.pending)return this.pending;
  const batch=[...this.channels.values()].filter(c=>c.more||c.error).sort((a,b)=>a.attempt-b.attempt).slice(0,4);
  if(!batch.length)return Promise.resolve();
  this.pending=Promise.all(batch.map(async channel=>{
   channel.attempt=++this.sequence;channel.error=false;
   try{
    const response=await this.fetchPage('/issues?state=open&sort=created&direction=desc&creator='+encodeURIComponent(channel.login),channel.page,channel.fresh===true);
    if(this.channels.get(channel.login)!==channel)return;
    const items=response.items.map(this.parsePost).filter(post=>post&&!post.anonymous&&post.author.toLowerCase()===channel.login);
    if(channel.page===1)channel.items=[];
    const existing=new Set(channel.items.map(post=>post.id));channel.items.push(...items.filter(post=>!existing.has(post.id)));
    channel.page++;channel.more=response.more;channel.fresh=false;
   }catch{if(this.channels.get(channel.login)===channel)channel.error=true}
   finally{if(this.channels.get(channel.login)===channel)channel.loaded=true}
  })).finally(()=>{this.pending=null});
  return this.pending;
 }
}
