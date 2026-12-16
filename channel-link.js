import{validLogin}from'./identity.js?v=journal81';
import{linkText}from'./link-words.js?v=journal111';
export const linkIcon='<svg class="ui-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m10 13 4-4m-6 6-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 3 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"/></svg>';
const checkIcon='<svg class="ui-icon" aria-hidden="true"><use href="#i-check"/></svg>';
export function channelLink(base,login){
 if(!validLogin(login))throw new TypeError('Invalid channel');
 const url=new URL(base);if(!['https:','http:'].includes(url.protocol))throw new TypeError('Invalid site URL');
 url.username='';url.password='';url.search='';url.hash='channel/'+encodeURIComponent(login.toLowerCase());return url.href;
}
export function bindChannelLink(root,login,locale){
 const button=root.querySelector('#channel-copy'),field=root.querySelector('#channel-link-input'),fallback=root.querySelector('#channel-link-fallback'),notice=root.querySelector('#channel-copy-status');
 if(!button||!field)return;
 let resetTimer;const address=channelLink(location.href,login),label=linkText(locale);field.value=address;field.setAttribute('aria-label',label);button.title=label;button.setAttribute('aria-label',label);button.innerHTML=linkIcon;
 field.onfocus=()=>field.select();
 button.onclick=async()=>{
  if(button.disabled)return;clearTimeout(resetTimer);
  button.disabled=true;button.setAttribute('aria-busy','true');notice.textContent='';fallback.hidden=true;
  try{
   if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
   await navigator.clipboard.writeText(address);if(!button.isConnected)return;
   button.innerHTML=checkIcon;button.title=linkText(locale,true);button.setAttribute('aria-label',linkText(locale,true));button.dataset.copied='true';notice.textContent=linkText(locale,true);
   resetTimer=setTimeout(()=>{if(!button.isConnected)return;button.innerHTML=linkIcon;button.title=label;button.setAttribute('aria-label',label);delete button.dataset.copied;notice.textContent=''},2500);
  }catch{
   if(!button.isConnected)return;button.innerHTML=linkIcon;button.title=label;button.setAttribute('aria-label',label);delete button.dataset.copied;fallback.hidden=false;field.focus({preventScroll:true});field.select();
  }finally{if(button.isConnected){button.disabled=false;button.removeAttribute('aria-busy')}}
 };
}
