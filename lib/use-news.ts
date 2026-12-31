'use client';
import {useEffect,useState} from 'react';
import {getSupabase,supabaseConfigured} from './supabase';
import type {ContentRow} from './cms-types';

// Cards never need the full story text, so lists leave body_en/body_kn out.
const CARD_FIELDS='id,slug,title_en,title_kn,summary_en,summary_kn,category_label_en,category_label_kn,image_url,published_at,sort_order,is_published';

/** Runs `load` now, when the tab regains focus or connection, and every 60 seconds. */
function useRefresh(load:(signal:AbortSignal)=>Promise<void>,deps:unknown[]){
 useEffect(()=>{const controller=new AbortController();const run=()=>void load(controller.signal);
  run();window.addEventListener('focus',run);window.addEventListener('online',run);const timer=window.setInterval(()=>{if(!document.hidden)run()},60000);
  return()=>{controller.abort();window.removeEventListener('focus',run);window.removeEventListener('online',run);clearInterval(timer)};
 },deps);// eslint-disable-line react-hooks/exhaustive-deps
}

/** Published stories, newest first. */
export function useNewsList(limit:number){
 const[rows,setRows]=useState<ContentRow[]>([]);const[hasMore,setHasMore]=useState(false);const[loading,setLoading]=useState(supabaseConfigured);const[error,setError]=useState(false);
 useRefresh(async signal=>{const db=getSupabase();if(!db)return;
  const{data,error}=await db.from('news').select(CARD_FIELDS).eq('is_published',true).order('sort_order').order('published_at',{ascending:false}).order('id').limit(limit+1).abortSignal(signal);
  if(signal.aborted)return;setLoading(false);setError(!!error);if(!error){const all=data as ContentRow[];setRows(all.slice(0,limit));setHasMore(all.length>limit)}
 },[limit]);
 return{rows,hasMore,loading,error};
}

/** One published story by its URL identifier. `slug` is null until the URL has been read. */
export function useNewsStory(slug:string|null){
 const[story,setStory]=useState<ContentRow|null>(null);const[loading,setLoading]=useState(supabaseConfigured);const[error,setError]=useState(false);
 useRefresh(async signal=>{const db=getSupabase();if(!db||slug===null)return;
  const{data,error}=await db.from('news').select('*').eq('is_published',true).eq('slug',slug).abortSignal(signal).maybeSingle();
  if(signal.aborted)return;setLoading(false);setError(!!error);if(!error)setStory(data as ContentRow|null);
 },[slug]);
 return{story,loading,error};
}

/** Text in the chosen language, falling back to the other one when it was left blank. */
export function newsText(row:ContentRow,key:'title'|'summary'|'body'|'category_label'|'author'|'author_bio'|'caption',kn:boolean){return (kn?row[`${key}_kn`]||row[`${key}_en`]:row[`${key}_en`]||row[`${key}_kn`])||''}
/** Rough reading time at 180 words a minute. */
export function newsMinutes(text:string){return Math.max(1,Math.round(text.split(/\s+/).filter(Boolean).length/180))}
export function newsHref(row:ContentRow){return '/news/details/?story='+encodeURIComponent(row.slug||'')}
export function newsDate(row:ContentRow,kn:boolean){return row.published_at?new Date(row.published_at).toLocaleDateString(kn?'kn-IN':'en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'long',year:'numeric'}):''}
export function newsDateTime(row:ContentRow,kn:boolean){return row.published_at?newsDate(row,kn)+', '+new Date(row.published_at).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'}).toUpperCase():''}
