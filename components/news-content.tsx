'use client';
import {useEffect,useState} from 'react';
import {ArrowUpRight,CalendarDays,MessageCircle,Newspaper} from 'lucide-react';
import {validImageUrl,type ContentRow} from '../lib/cms-types';
import {newsDate,newsDateTime,newsHref,newsMinutes,newsText,useNewsList,useNewsStory} from '../lib/use-news';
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

/** Each line is a paragraph; a line starting with # or ## is a sub-heading. */
function StoryBody({text}:{text:string}){return <div className="news-article-body">{text.split('\n').map(line=>line.trim()).filter(Boolean).map((line,i)=>/^#+\s*\S/.test(line)?<h2 key={i}>{line.replace(/^#+\s*/,'')}</h2>:<p key={i}>{line}</p>)}</div>}

export function NewsArticle(){
 const{kn,setKn,t}=useSiteLanguage();const[slug,setSlug]=useState<string|null>(null);
 useEffect(()=>{setSlug(new URLSearchParams(window.location.search).get('story')||'')},[]);
 const{story,loading,error}=useNewsStory(slug);const latest=useNewsList(12);
 const text=(key:Parameters<typeof newsText>[1])=>story?newsText(story,key,kn):'';
 const category=text('category_label'),summary=text('summary'),caption=text('caption'),bio=text('author_bio'),body=text('body');
 const author=text('author')||t('STAR1 Kannada','ಸ್ಟಾರ್1 ಕನ್ನಡ');const initial=<span className="news-avatar" aria-hidden="true">{Array.from(author)[0].toUpperCase()}</span>;
 // Stories from the same place or category come first, then the newest ones.
 const others=latest.rows.filter(row=>row.id!==story?.id);const same=others.filter(row=>category&&newsText(row,'category_label',kn)===category);
 const more=[...same,...others.filter(row=>!same.includes(row))].slice(0,3);const minutes=newsMinutes(body);
 return <PublicShell kn={kn} setKn={setKn} active="/news/"><section className="news-page"><div className="news-card">
  {loading?<p role="status">{t('Loading story…','ಸುದ್ದಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ…')}</p>:story?<article className="news-article">
   <nav className="news-crumbs" aria-label={t('Breadcrumb','ಪುಟದ ಹಾದಿ')}><a href="/">{t('Home','ಮುಖಪುಟ')}</a> › <a href="/news/">{t('News','ಸುದ್ದಿ')}</a>{category&&<> › <span>{category}</span></>}</nav>
   {category&&<div className="news-place">{category}</div>}
   <h1>{text('title')}</h1>{summary&&<p className="news-article-summary">{summary}</p>}
   <div className="news-byline">{initial}<div><b>{author}</b><small>{t('Published: ','ಪ್ರಕಟಣೆ: ')}{newsDateTime(story,kn)} · {minutes} {t('min read','ನಿಮಿಷದ ಓದು')}</small></div></div>
   <figure><img src={photo(story)} alt={caption||text('title')}/>{caption&&<figcaption>{caption}</figcaption>}</figure>
   <NewsShare story={story} kn={kn}/>
   <StoryBody text={body}/>
   <a className="news-tip" href="https://wa.me/917406401473" target="_blank" rel="noopener noreferrer"><MessageCircle size={26}/><span><b>{t('Have a story for us?','ನಿಮ್ಮ ಊರಿನ ಸುದ್ದಿ ಇದೆಯೇ?')}</b><small>{t('Send news, photos and videos from your area on WhatsApp.','ನಿಮ್ಮ ಊರಿನ ಸುದ್ದಿ, ಫೋಟೋ ಮತ್ತು ವಿಡಿಯೋಗಳನ್ನು ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಕಳುಹಿಸಿ.')}</small></span><ArrowUpRight size={20}/></a>
   {bio&&<aside className="news-author">{initial}<div><h2>{author}</h2><p>{bio}</p></div></aside>}
  </article>
  :<div className="news-missing"><h1>{error?t('Story could not be loaded','ಸುದ್ದಿ ಲೋಡ್ ಆಗಲಿಲ್ಲ'):t('Story unavailable','ಸುದ್ದಿ ಲಭ್ಯವಿಲ್ಲ')}</h1><p>{error?t('Please refresh and try again.','ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'):t('This story may have been removed or its link has changed.','ಈ ಸುದ್ದಿಯನ್ನು ತೆಗೆದುಹಾಕಿರಬಹುದು ಅಥವಾ ಲಿಂಕ್ ಬದಲಾಗಿರಬಹುದು.')}</p></div>}
  {!!more.length&&<div className="news-more"><h2>{t('More news','ಇನ್ನಷ್ಟು ಸುದ್ದಿಗಳು')}</h2>{more.map(row=><a key={row.id} href={newsHref(row)}><img src={photo(row)} alt="" loading="lazy"/><div><span className="news-place">{newsText(row,'category_label',kn)||t('News','ಸುದ್ದಿ')}</span><h3>{newsText(row,'title',kn)}</h3><small>{newsDate(row,kn)}</small></div></a>)}<a className="news-more-all" href="/news/">{t('View all news','ಎಲ್ಲ ಸುದ್ದಿಗಳನ್ನು ನೋಡಿ')}<ArrowUpRight size={16}/></a></div>}
 </div></section></PublicShell>;
}
