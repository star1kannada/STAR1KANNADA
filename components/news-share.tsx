'use client';
import {useState} from 'react';
import {Check,Link2,Send,Share2} from 'lucide-react';
import type {ContentRow} from '../lib/cms-types';
import {newsHref,newsText} from '../lib/use-news';
import SocialIcon from './social-icon';
/** Share row on a story page. Only rendered in the browser, after the story has loaded. */
export default function NewsShare({story,kn}:{story:ContentRow;kn:boolean}){
 const[copied,setCopied]=useState(false);const t=(en:string,ka:string)=>kn?ka:en;
 const title=newsText(story,'title',kn);const url=window.location.origin+newsHref(story);
 const u=encodeURIComponent(url),text=encodeURIComponent(title);
 const links=[['whatsapp',t('WhatsApp','ವಾಟ್ಸಾಪ್'),'https://wa.me/?text='+encodeURIComponent(title+'\n'+url)],['facebook',t('Facebook','ಫೇಸ್‌ಬುಕ್'),'https://www.facebook.com/sharer/sharer.php?u='+u],['telegram',t('Telegram','ಟೆಲಿಗ್ರಾಂ'),'https://t.me/share/url?url='+u+'&text='+text],['x',t('X','ಎಕ್ಸ್'),'https://twitter.com/intent/tweet?text='+text+'&url='+u]];
 async function copy(){try{await navigator.clipboard.writeText(url);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{window.prompt(t('Copy this link:','ಈ ಲಿಂಕ್ ನಕಲಿಸಿ:'),url)}}
 return <div className="news-share" role="group" aria-label={t('Share this news','ಈ ಸುದ್ದಿ ಹಂಚಿಕೊಳ್ಳಿ')}><span>{t('Share','ಹಂಚಿಕೊಳ್ಳಿ')}</span>
  {links.map(([id,label,href])=><a key={id} href={href} target="_blank" rel="noopener noreferrer">{id==='telegram'?<Send size={18} color="#229ED9"/>:<SocialIcon platform={id}/>}{label}</a>)}
  <button type="button" onClick={copy} aria-live="polite">{copied?<Check size={17}/>:<Link2 size={17}/>}{copied?t('Copied','ನಕಲಾಯಿತು'):t('Copy link','ಲಿಂಕ್ ನಕಲಿಸಿ')}</button>
  {'share' in navigator&&<button type="button" onClick={()=>{navigator.share({title,url}).catch(()=>{})}}><Share2 size={17}/>{t('More','ಇನ್ನಷ್ಟು')}</button>}
 </div>;
}
