// Photo shortcuts must not consume text selection or browser shortcuts.
export function photoKeyStep(event,rtl=false){
 if(event.defaultPrevented||event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return 0;
 if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return 0;
 if(event.target?.isContentEditable||event.target?.closest?.('input,textarea,select,[role="textbox"],[role="combobox"],.comments'))return 0;
 return (event.key==='ArrowLeft')!==rtl?-1:1;
}
