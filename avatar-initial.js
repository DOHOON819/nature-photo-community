const graphemes=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;

// Keep joined emoji and combining marks together in a nickname's small emblem.
export function avatarInitial(value){
 const name=String(value??'').trim().normalize('NFC');
 return graphemes?graphemes.segment(name)[Symbol.iterator]().next().value?.segment??'':Array.from(name)[0]||'';
}
