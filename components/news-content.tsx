'use client';
import {useEffect,useState} from 'react';
import {ArrowLeft,ArrowUpRight,CalendarDays,Newspaper} from 'lucide-react';
import {validImageUrl,type ContentRow} from '../lib/cms-types';
import {newsDate,newsHref,newsText,useNewsList,useNewsStory} from '../lib/use-news';
import {useSiteLanguage} from '../lib/use-site-language';
import NewsShare from './news-share';
import PublicShell,{PageIntro} from './public-shell';

const PAGE_SIZE=24;
const photo=(row:ContentRow)=>row.image_url&&validImageUrl(row.image_url)?row.image_url:'/logo-web.png';
function NewsCard({row,kn}:{row:ContentRow;kn:boolean}){return <a className="listing-event-card" href={newsHref(row)}><div className="listing-event-image"><img src={photo(row)} alt="" loading="lazy"/><span>{newsText(row,'category_label',kn)||(kn?'ಸುದ್ದಿ':'News')}</span></div><div><small><CalendarDays size={14}/>{newsDate(row,kn)}</small><h2>{newsText(row,'title',kn)}</h2><p>{newsText(row,'summary',kn)}</p><b>{kn?'ಸುದ್ದಿ ಓದಿ':'Read story'}<ArrowUpRight size={17}/></b></div></a>}

export default function NewsContent(){
 const{kn,setKn,t}=useSiteLanguage();const[limit,setLimit]=useState(PAGE_SIZE);const{rows,hasMore,loading,error}=useNewsList(limit);
 return <PublicShell kn={kn} setKn={setKn} active="/news/"><PageIntro eyebrow={t('FROM OUR NEWSROOM','ನಮ್ಮ ಸುದ್ದಿಮನೆಯಿಂದ')} title={t('Latest','ಇತ್ತೀಚಿನ')} accent={t('news.','ಸುದ್ದಿ.')} body={t('News that matters, from Karnataka and beyond.','ಕರ್ನಾಟಕ ಮತ್ತು ಅದರಾಚೆಯ ಮಹತ್ವದ ಸುದ್ದಿಗಳು.')}/>
  <section className="public-list-section">
   {loading?<p role="status">{t('Loading news…','ಸುದ್ದಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ…')}</p>:<div className="public-events-grid">{rows.map(row=><NewsCard key={row.id} row={row} kn={kn}/>)}</div>}
   {!loading&&!error&&!rows.length&&<div className="public-empty"><Newspaper size={35}/><h2>{t('No news yet','ಇನ್ನೂ ಸುದ್ದಿಗಳಿಲ್ಲ')}</h2><p>{t('Our latest stories will appear here. Check back soon.','ನಮ್ಮ ಇತ್ತೀಚಿನ ಸುದ್ದಿಗಳು ಇಲ್ಲಿ ಪ್ರಕಟವಾಗುತ್ತವೆ. ಶೀಘ್ರದಲ್ಲೇ ಮತ್ತೆ ಭೇಟಿ ನೀಡಿ.')}</p></div>}
   {error&&<p role="alert">{t('News could not be loaded. Please refresh and try again.','ಸುದ್ದಿ ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.')}</p>}
   {hasMore&&<div className="view-more-row"><button className="btn gold" onClick={()=>setLimit(n=>n+PAGE_SIZE)}>{t('Load more news','ಇನ್ನಷ್ಟು ಸುದ್ದಿ')}</button></div>}
  </section></PublicShell>;
}

export function NewsArticle(){
 const{kn,setKn,t}=useSiteLanguage();const[slug,setSlug]=useState<string|null>(null);
 useEffect(()=>{setSlug(new URLSearchParams(window.location.search).get('story')||'')},[]);
 const{story,loading,error}=useNewsStory(slug);const latest=useNewsList(4);const more=latest.rows.filter(row=>row.id!==story?.id).slice(0,3);
 const summary=story?newsText(story,'summary',kn):'';
 return <PublicShell kn={kn} setKn={setKn} active="/news/"><section className="public-event-detail"><a className="text-back" href="/news/"><ArrowLeft size={16}/>{t('All news','ಎಲ್ಲ ಸುದ್ದಿಗಳು')}</a>
  {loading?<p role="status">{t('Loading story…','ಸುದ್ದಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ…')}</p>:story?<article className="news-article"><div className="eyebrow">{newsText(story,'category_label',kn)||t('News','ಸುದ್ದಿ')}</div><h1>{newsText(story,'title',kn)}</h1><p className="news-article-date"><CalendarDays size={16}/>{newsDate(story,kn)}</p><NewsShare story={story} kn={kn}/><img src={photo(story)} alt=""/>{summary&&<p className="news-article-summary">{summary}</p>}<div className="news-article-body">{newsText(story,'body',kn)}</div></article>
  :<div className="public-empty"><h1>{error?t('Story could not be loaded','ಸುದ್ದಿ ಲೋಡ್ ಆಗಲಿಲ್ಲ'):t('Story unavailable','ಸುದ್ದಿ ಲಭ್ಯವಿಲ್ಲ')}</h1><p>{error?t('Please refresh and try again.','ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'):t('This story may have been removed or its link has changed.','ಈ ಸುದ್ದಿಯನ್ನು ತೆಗೆದುಹಾಕಿರಬಹುದು ಅಥವಾ ಲಿಂಕ್ ಬದಲಾಗಿರಬಹುದು.')}</p></div>}
  {!!more.length&&<div className="related-events"><div className="section-heading"><h2>{t('More','ಇನ್ನಷ್ಟು')} <em>{t('news.','ಸುದ್ದಿ.')}</em></h2><a className="rail-view-all" href="/news/">{t('View all news','ಎಲ್ಲ ಸುದ್ದಿಗಳನ್ನು ನೋಡಿ')}<ArrowUpRight size={16}/></a></div><div className="public-events-grid">{more.map(row=><NewsCard key={row.id} row={row} kn={kn}/>)}</div></div>}
 </section></PublicShell>;
}
