import{validLogin}from'./identity.js?v=journal162';
import{bindCopyLink}from'./copy-link.js?v=journal119';
export{linkIcon}from'./copy-link.js?v=journal119';
export function channelLink(base,login){
 if(!validLogin(login))throw new TypeError('Invalid channel');
 const url=new URL(base);if(!['https:','http:'].includes(url.protocol))throw new TypeError('Invalid site URL');
 url.username='';url.password='';url.search='';url.hash='channel/'+encodeURIComponent(login.toLowerCase());return url.href;
}
export function bindChannelLink(root,login,locale){
 bindCopyLink({button:root.querySelector('#channel-copy'),field:root.querySelector('#channel-link-input'),fallback:root.querySelector('#channel-link-fallback'),notice:root.querySelector('#channel-copy-status'),address:channelLink(location.href,login),locale});
}
