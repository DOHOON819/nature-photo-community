// Session-only reading positions for the two public feeds.
export class FeedScrollMemory{
 constructor({mode,view,root,header,tabs}){Object.assign(this,{mode,view,root,header,tabs});this.marks=new Map();this.pending=false;this.stop=null}
 remember(){
  if(this.pending||this.view()!=='community'||!['discover','following'].includes(this.mode())||this.root().hidden)return;
  this.stop?.();this.pending=true;
  const edge=Math.max(this.header()?.getBoundingClientRect().bottom||0,this.tabs()?.getBoundingClientRect().bottom||0);
  const card=[...this.root().querySelectorAll('[data-post-id]')].find(e=>{const r=e.getBoundingClientRect();return r.bottom>edge+24&&r.top<innerHeight});
  this.marks.set(this.mode(),{id:card?.dataset.postId,top:card?.getBoundingClientRect().top||0,scroll:scrollY,width:innerWidth});
 }
 finish(next,restore=true,changed=true){
  if(!this.pending&&!changed)return;
  this.pending=false;this.stop?.();const mark=this.marks.get(next);if(!restore||!['discover','following'].includes(next))return;if(!mark){if(this.view()==='community')scrollTo({top:0,behavior:'instant'});return}
  const controller=new AbortController();let observer,changes,timer;
  const stop=()=>{controller.abort();observer?.disconnect();changes?.disconnect();clearTimeout(timer);if(this.stop===stop)this.stop=null};this.stop=stop;
  for(const type of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(type,stop,{once:true,capture:true,passive:true,signal:controller.signal});
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(controller.signal.aborted)return;
   const valid=()=>this.view()==='community'&&this.mode()===next&&!this.root().hidden;
   if(!valid()){stop();return}
   let focused=false;
   const align=()=>{
    if(!valid()){stop();return}const card=mark.id?this.root().querySelector('[data-post-id="'+mark.id+'"]'):null;
    if(card){
     if(!focused||document.activeElement===document.body){card.querySelector('[data-public-photo]')?.focus({preventScroll:true});focused=true}
     const offset=mark.width===innerWidth?mark.top:Math.max(this.header()?.getBoundingClientRect().bottom||0,this.tabs()?.getBoundingClientRect().bottom||0)+12;
     const delta=card.getBoundingClientRect().top-offset;if(Math.abs(delta)>1)scrollBy({top:delta,behavior:'instant'});
    }else if(!mark.id){scrollTo({top:mark.scroll,behavior:'instant'})}
    else{scrollTo({top:0,behavior:'instant'});stop()}
   };
   align();if(controller.signal.aborted)return;
   observer=new ResizeObserver(align);observer.observe(this.root());changes=new MutationObserver(align);changes.observe(this.root(),{childList:true});timer=setTimeout(stop,1000);
  }));
 }
}
