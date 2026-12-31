'use client';
import {ArrowUpRight,CalendarDays} from 'lucide-react';
import {validImageUrl} from '../lib/cms-types';
import {newsDate,newsHref,newsText,useNewsList} from '../lib/use-news';
import AutoRail from './auto-rail';
/** Homepage "Latest news" row. Hidden until at least one story is published. */
export default function NewsRail({kn}:{kn:boolean}){
 const{rows}=useNewsList(10);const t=(en:string,ka:string)=>kn?ka:en;
 if(!rows.length)return null;
 return <section id="news" className="section"><AutoRail heading={<div><div className="eyebrow">{t('FROM OUR NEWSROOM','ನಮ್ಮ ಸುದ್ದಿಮನೆಯಿಂದ')}</div><h2>{t('Latest','ಇತ್ತೀಚಿನ')} <em>{t('news.','ಸುದ್ದಿ.')}</em></h2></div>} label={t('Latest news','ಇತ್ತೀಚಿನ ಸುದ್ದಿ')} kn={kn} viewAll="/news/" viewLabel={t('View all news','ಎಲ್ಲ ಸುದ್ದಿಗಳನ್ನು ನೋಡಿ')}>
  {rows.map(row=><a className="event-card" key={row.id} href={newsHref(row)}><div className="event-image"><img src={row.image_url&&validImageUrl(row.image_url)?row.image_url:'/logo-web.png'} alt="" loading="lazy"/></div><div className="event-body"><div className="eyebrow plain">{newsText(row,'category_label',kn)||t('News','ಸುದ್ದಿ')}</div><h3>{newsText(row,'title',kn)}</h3><div className="event-meta"><CalendarDays size={14}/>{newsDate(row,kn)}</div><span className="card-detail-link">{t('Read story','ಸುದ್ದಿ ಓದಿ')}<ArrowUpRight size={14}/></span></div></a>)}
 </AutoRail></section>;
}
