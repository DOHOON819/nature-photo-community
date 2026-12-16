// Keep guide searches and reading positions within the current app session.
export class GuideMemory{
 constructor({active,root,header}){Object.assign(this,{active,root,header});this.marks=new Map();this.stop=null}
 remember(key,search){
  if(this.stop||this.active()!==key)return;
  const edge=this.header()?.getBoundingClientRect().bottom||0;
  const card=[...this.root().querySelectorAll('.specimen')].find(e=>{const r=e.getBoundingClientRect();return r.bottom>edge+24&&r.top<innerHeight});
  this.marks.set(key,{...search,id:card?.querySelector('[data-photo]')?.dataset.photo,top:card?.getBoundingClientRect().top||0,scroll:scrollY,width:innerWidth,height:innerHeight});
 }
 get(key){return this.marks.get(key)}
 clear(key){this.marks.delete(key)}
 cancel(){this.stop?.()}
 restore(key){
  this.cancel();const mark=this.get(key);if(!mark)return false;
  const controller=new AbortController();let observer,changes,timer,focused=false;
  const stop=()=>{controller.abort();observer?.disconnect();changes?.disconnect();clearTimeout(timer);if(this.stop===stop)this.stop=null};this.stop=stop;
  for(const type of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(type,stop,{once:true,capture:true,passive:true,signal:controller.signal});
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(controller.signal.aborted)return;
   const align=()=>{
    if(this.active()!==key){stop();return}
    const button=mark.id?this.root().querySelector('[data-photo="'+mark.id+'"]'):null,card=button?.closest('.specimen');
    if(card){
     if(!focused||document.activeElement===document.body){button.focus({preventScroll:true});focused=true}
     const offset=mark.width===innerWidth&&mark.height===innerHeight?mark.top:(this.header()?.getBoundingClientRect().bottom||0)+12;
     const delta=card.getBoundingClientRect().top-offset;if(Math.abs(delta)>1)scrollBy({top:delta,behavior:'instant'});
    }else if(!mark.id)scrollTo({top:mark.scroll,behavior:'instant'});
   };
   align();if(controller.signal.aborted)return;
   observer=new ResizeObserver(align);observer.observe(this.root());changes=new MutationObserver(align);changes.observe(this.root(),{childList:true});timer=setTimeout(stop,1000);
  }));
  return true;
 }
}
