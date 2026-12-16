/* Single-finger page gestures; scrolling, zooming and form controls stay native. */
export function enablePageSwipe(root, selector, turnPage){
 let gesture=null,suppressClickUntil=0;
 const zoomed=()=>window.visualViewport&&window.visualViewport.scale>1.02;
 root.addEventListener('pointerdown',event=>{
  suppressClickUntil=0;
  if(event.pointerType!=='touch'||!event.isPrimary||zoomed())return;
  const target=event.target instanceof Element?event.target:null;
  if(!target?.closest(selector)||target.closest('a,input,textarea,select,button:not(.mounted-photo),[contenteditable="true"]'))return;
  gesture={id:event.pointerId,x:event.clientX,y:event.clientY,at:performance.now()};
 },{passive:true});
 document.addEventListener('pointerdown',event=>{if(event.pointerType==='touch')gesture=null},{capture:true,passive:true});
 document.addEventListener('pointercancel',()=>gesture=null,{passive:true});
 root.addEventListener('contextmenu',()=>gesture=null);
 document.addEventListener('pointerup',event=>{
  if(!gesture||event.pointerId!==gesture.id)return;
  const start=gesture;gesture=null;
  if(zoomed()||performance.now()-start.at>1200)return;
  const dx=event.clientX-start.x,dy=event.clientY-start.y;
  if(Math.abs(dx)<56||Math.abs(dx)<Math.abs(dy)*1.6)return;
  suppressClickUntil=performance.now()+600;
  turnPage((dx<0?1:-1)*(document.documentElement.dir==='rtl'?-1:1));
 },{passive:true});
 root.addEventListener('click',event=>{
  if(event.detail>0&&performance.now()<suppressClickUntil){event.preventDefault();event.stopImmediatePropagation();suppressClickUntil=0}
 },true);
}
