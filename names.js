export function localizedName(species,locale,names={}){
 const variants={ 'zh-CN':['zh-CN','zh'],no:['no','nb'],tl:['tl','fil'] };
 const entry=names[String(species.id)]||{};
 for(const code of variants[locale]||[locale])if(entry[code])return{text:entry[code],kind:'common'};
 if(locale==='ko'&&/[가-힣]/.test(species.commonName||''))return{text:species.commonName,kind:'common'};
 if(locale==='en'&&species.englishName&&species.englishName!==species.scientificName)return{text:species.englishName,kind:'common'};
 return{text:species.scientificName,kind:'scientific'};
}
export function photographer(attribution){return String(attribution||'').replace(/^\(c\)\s*/,'').replace(/^no rights reserved, uploaded by\s*/i,'').split(/, some rights reserved/i)[0]}
