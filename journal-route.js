import {validLogin} from './identity.js?v=journal162';
import {groupDefs} from './taxonomy.js?v=journal81';

export function guideHash(kingdom,group){return '#guide/'+(group==='all'?kingdom:group)}

export function routeFromHash(hash){
 const photo=String(hash).match(/^#photo\/([1-9]\d*)$/);if(photo&&Number.isSafeInteger(Number(photo[1])))return{view:'community',mode:'discover',channel:null,photo:Number(photo[1])};
 if(hash==='#search')return{view:'library',mode:'mine',channel:null,library:'all'};
 if(hash==='#library'||hash==='#library/recent'||hash==='#library/liked')return{view:'library',mode:'mine',channel:null,library:hash.endsWith('/liked')?'liked':'recent'};
 if(hash==='#notebook')return{view:'community',mode:'mine',channel:null};
 if(hash==='#community')return{view:'community',mode:'discover',channel:null};
 if(hash==='#guide')return{view:'guide',mode:'mine',channel:null,guide:{kingdom:'All',group:'all'}};
 if(String(hash).startsWith('#guide/')){
  let key='';try{key=decodeURIComponent(String(hash).slice(7))}catch{}
  const entry=groupDefs.find(([id])=>id===key),guide=entry?{kingdom:entry[1],group:entry[0]}:['All','Plants','Animals','Fungi'].includes(key)?{kingdom:key,group:'all'}:null;
  return{view:'guide',mode:'mine',channel:null,guide};
 }
 if(hash==='#observations')return{view:'community',mode:'discover',channel:null};
 if(hash==='#following')return{view:'community',mode:'following',channel:null};
 const match=String(hash).match(/^#channel\/([^/]+)$/);
 if(match){try{const login=decodeURIComponent(match[1]);if(validLogin(login))return{view:'community',mode:null,channel:login}}catch{}}
 return{view:'community',mode:'discover',channel:null};
}
export function hashForMode(mode){return{mine:'#notebook',discover:'#observations',following:'#following'}[mode]||'#observations'}
