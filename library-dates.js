// Both the grouping key and visible date use the viewer's time zone.
export function createLibraryDayFormatter(locale='ko',timeZone){
 const keyFormat=new Intl.DateTimeFormat('en-CA',{calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',timeZone});
 const labelFormat=new Intl.DateTimeFormat(locale,{dateStyle:'long',timeZone});
 return value=>{
  if(!Number.isFinite(value)||value<=0)return null;
  const date=new Date(value);if(Number.isNaN(date.getTime()))return null;
  const parts=Object.fromEntries(keyFormat.formatToParts(date).map(p=>[p.type,p.value]));
  return{key:[parts.year.padStart(4,'0'),parts.month,parts.day].join('-'),label:labelFormat.format(date)};
 };
}
