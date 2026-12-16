export function normalizeObservation(value={}){
 const candidate=typeof value?.observedAt==='string'?value.observedAt:'';
 const parsed=/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(candidate)?new Date(candidate+'T12:00:00Z'):null;
 const observedAt=parsed&&Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===candidate?candidate:'';
 const location=typeof value?.location==='string'?value.location.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,100):'';
 return{observedAt,location};
}
export function encodeObservation(value){
 const observation=normalizeObservation(value);
 return observation.observedAt||observation.location?`<!-- nature-observation:${encodeURIComponent(JSON.stringify({v:1,...observation}))} -->`:'';
}
export function decodeObservation(body){
 const raw=String(body||'').match(/<!-- nature-observation:([^\s]{1,3000}) -->/)?.[1];
 try{const value=JSON.parse(decodeURIComponent(raw));return value?.v===1?normalizeObservation(value):normalizeObservation()}catch{return normalizeObservation()}
}
