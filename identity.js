export const PROFILE_KEY='nature-profile-v1';
export const FOLLOW_KEY='nature-following-v1';
export const validLogin=s=>typeof s==='string'&&/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(s);
const nicknameSegments=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
export function cleanNickname(value){
 const name=Array.from(String(value||'').normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g,'').trim()).filter(part=>part.length!==1||!/[\ud800-\udfff]/.test(part)).join('');
 if(name.length<=30)return name;
 let result='';
 for(const part of nicknameSegments?nicknameSegments.segment(name):Array.from(name)){const segment=typeof part==='string'?part:part.segment;if(result.length+segment.length>30)break;result+=segment}
 return result.trimEnd();
}
export function readProfile(storage=localStorage){
 try{const p=JSON.parse(storage.getItem(PROFILE_KEY)||'null');if(p&&typeof p.id==='string'&&/^[a-z\d-]{16,50}$/i.test(p.id))return{id:p.id,nickname:cleanNickname(p.nickname),anonymous:p.anonymous===true}}catch{}
 return{id:crypto.randomUUID(),nickname:'',anonymous:false};
}
export function saveProfile(profile,storage=localStorage){storage.setItem(PROFILE_KEY,JSON.stringify(profile));return profile}
export function readFollowing(storage=localStorage){try{return [...new Set(JSON.parse(storage.getItem(FOLLOW_KEY)||'[]').filter(validLogin).map(x=>x.toLowerCase()))]}catch{return[]}}
export function toggleFollowing(login,storage=localStorage){if(!validLogin(login))throw Error('Invalid channel');const key=login.toLowerCase(),list=readFollowing(storage);const next=list.includes(key)?list.filter(x=>x!==key):[...list,key];storage.setItem(FOLLOW_KEY,JSON.stringify(next));return next}
export function encodeAuthor({nickname,anonymous,id},entryId){
 const metadata={v:1,nickname:anonymous?'':cleanNickname(nickname),anonymous:anonymous===true,entryId:entryId||null};
 return '<!-- nature-author:'+encodeURIComponent(JSON.stringify(metadata))+' -->';
}
export function decodeAuthor(body){
 const match=String(body||'').match(/<!-- nature-author:([^\s]+) -->/);if(!match||match[1].length>4000)return null;
 try{const data=JSON.parse(decodeURIComponent(match[1]));if(data.v!==1)return null;return{nickname:cleanNickname(data.nickname),anonymous:data.anonymous===true,entryId:typeof data.entryId==='string'&&/^[a-z\d-]{16,50}$/i.test(data.entryId)?data.entryId:null}}catch{return null}
}
