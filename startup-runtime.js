// Included in the generated classic script so module failures cannot disable recovery.
const panel=document.getElementById('startup-error'),retry=document.getElementById('startup-retry');
let ready=false;
function showStartupError(){
 if(ready||!panel.hidden)return;
 let locale=document.documentElement.lang||'ko';
 try{locale=localStorage.getItem('lang')||locale}catch{}
 const labels=words[locale]||words.en;
 document.getElementById('startup-message').textContent=labels[0];retry.querySelector('span').textContent=labels[1];
 document.documentElement.lang=words[locale]?locale:'en';document.documentElement.dir=['ar','he','fa','ur'].includes(locale)?'rtl':'ltr';
 document.body.dataset.startup='error';panel.hidden=false;retry.focus({preventScroll:true});
}
const deadline=setTimeout(showStartupError,20000);
window.addEventListener('error',event=>{if(event.target instanceof HTMLScriptElement||event.error)showStartupError()},{capture:true});
window.addEventListener('unhandledrejection',showStartupError);
window.addEventListener('nature-app-ready',()=>{
 ready=true;clearTimeout(deadline);const focused=panel.contains(document.activeElement);panel.hidden=true;delete document.body.dataset.startup;
 if(focused)document.getElementById('journal-discover')?.focus({preventScroll:true});
},{once:true});
retry.addEventListener('click',()=>location.reload());
