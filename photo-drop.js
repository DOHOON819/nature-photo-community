/* Drop files through the same input and validation as the file picker. */
export function bindPhotoDrop({picker,input,dialog,enabled=()=>true,onMultiple,onError}){
 let depth=0;
 const files=event=>Array.from(event.dataTransfer?.types||[]).includes('Files');
 const ready=()=>dialog.open&&!input.disabled&&enabled();
 const reset=()=>{depth=0;delete picker.dataset.dragging};
 const highlight=event=>{if(!ready()||!files(event))return;event.preventDefault();event.dataTransfer.dropEffect='copy';picker.dataset.dragging='true'};
 picker.addEventListener('dragenter',event=>{if(ready()&&files(event)){depth++;highlight(event)}});
 picker.addEventListener('dragover',highlight);
 picker.addEventListener('dragleave',()=>{depth=Math.max(0,depth-1);if(!depth)reset()});
 picker.addEventListener('drop',event=>{
  reset();if(!ready()||!files(event))return;event.preventDefault();
  const incoming=event.dataTransfer.files;if(!incoming.length)return;
  if(incoming.length!==1){onMultiple();return}
  try{const transfer=new DataTransfer();transfer.items.add(incoming[0]);input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}))}catch{onError()}
 });
 document.addEventListener('dragover',event=>{if(!dialog.open||!files(event))return;event.preventDefault();if(!ready()||!picker.contains(event.target)){event.dataTransfer.dropEffect='none';reset()}});
 document.addEventListener('drop',event=>{if(dialog.open&&files(event))event.preventDefault();reset()});
 document.addEventListener('dragend',reset);
 document.addEventListener('keydown',event=>{if(event.key==='Escape')reset()});
 dialog.addEventListener('close',reset);input.form?.addEventListener('reset',reset);
}
