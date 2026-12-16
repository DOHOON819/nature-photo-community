import{readFile,writeFile,mkdir}from'node:fs/promises';
import{languages}from'../languages.js';
import{journalText}from'../journal-words.js';
import{libraryText}from'../library-words.js';
const template=JSON.parse(await readFile(new URL('../manifest.webmanifest',import.meta.url),'utf8'));
const directory=new URL('../manifests/',import.meta.url),check=process.argv.includes('--check');
if(!check)await mkdir(directory,{recursive:true});
for(const[locale]of languages){
 const name=journalText(locale,'notebook');
 const manifest={...template,name,short_name:name,lang:locale,start_url:'../#observations',scope:'../',icons:template.icons.map(icon=>({...icon,src:icon.src.replace('./','../')})),shortcuts:[{name,url:'../#notebook'},{name:libraryText(locale,'library'),url:'../#library/recent'}]};
 const content=JSON.stringify(manifest,null,2)+'\n',file=new URL(locale+'.webmanifest',directory);
 if(check){const actual=await readFile(file,'utf8');if(actual.replaceAll('\r\n','\n')!==content)throw Error('Run npm run build:app-manifests to update '+locale)}else await writeFile(file,content);
}
