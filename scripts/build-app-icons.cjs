// Rasterize the repository SVG marks at the sizes used by home screens.
const {chromium}=require(process.env.NATURE_PLAYWRIGHT||'playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.NATURE_BROWSER});
 try{
  const page=await browser.newPage({deviceScaleFactor:1});
  for(const [size,source,target] of [[192,'nature-mark.svg','app-icon-192.png'],[512,'nature-mark.svg','app-icon-512.png'],[512,'nature-mark-maskable.svg','app-icon-maskable-512.png'],[180,'nature-mark-maskable.svg','apple-touch-icon.png']]){
   await page.setViewportSize({width:size,height:size});
   const svg=fs.readFileSync(path.join(root,'assets',source),'utf8');
   await page.setContent('<style>html,body{margin:0;width:100%;height:100%;overflow:hidden}svg{display:block;width:100%;height:100%}</style>'+svg);
   await page.screenshot({path:path.join(root,'assets',target),omitBackground:true});
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
