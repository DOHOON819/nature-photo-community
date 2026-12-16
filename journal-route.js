import {validLogin} from './identity.js?v=journal32';

export function routeFromHash(hash){
 if(hash==='#notebook')return{view:'community',mode:'mine',channel:null};
 if(hash==='#community')return{view:'community',mode:'discover',channel:null};
 if(hash==='#guide')return{view:'guide',mode:'mine',channel:null};
 if(hash==='#observations')return{view:'community',mode:'discover',channel:null};
 if(hash==='#following')return{view:'community',mode:'following',channel:null};
 const match=String(hash).match(/^#channel\/([^/]+)$/);
 if(match){try{const login=decodeURIComponent(match[1]);if(validLogin(login))return{view:'community',mode:null,channel:login}}catch{}}
 return{view:'community',mode:'discover',channel:null};
}
export function hashForMode(mode){return{mine:'#notebook',discover:'#observations',following:'#following'}[mode]||'#observations'}
