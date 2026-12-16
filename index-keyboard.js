// Move focus through the visible photo index without choosing a record.
export function bindIndexKeys(grid){
 grid.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
  const current=event.target.closest('[data-record-choice]');if(!current||!grid.contains(current))return;
  const choices=[...grid.querySelectorAll('[data-record-choice]')],index=choices.indexOf(current),top=choices[0].getBoundingClientRect().top;
  const columns=choices.filter(button=>Math.abs(button.getBoundingClientRect().top-top)<2).length||1,rtl=getComputedStyle(grid).direction==='rtl';
  let next=index;
  if(event.key==='Home')next=0;
  else if(event.key==='End')next=choices.length-1;
  else if(event.key==='ArrowDown')next=index+columns;
  else if(event.key==='ArrowUp')next=index-columns;
  else next=index+((event.key==='ArrowLeft')!==rtl?-1:1);
  next=Math.max(0,Math.min(choices.length-1,next));event.preventDefault();
  if(next!==index){choices[next].focus({preventScroll:true});choices[next].scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})}
 });
}
