'use client';
import {useEffect,useState} from 'react';
import {ArrowRight,CalendarDays,Clock,Handshake,Images,IndianRupee,Newspaper,PanelsTopLeft,Plus,RefreshCw,ShieldCheck} from 'lucide-react';
import type {ContentKind,ContentRow} from '../../lib/cms-types';
import {titleOf} from '../../lib/cms-types';
import type {DonationSubmission} from '../../lib/donations';
import Link from 'next/link';
import {useAdmin} from './auth';

const kinds:{kind:ContentKind;label:string;Icon:typeof CalendarDays;add:string}[]=[
 {kind:'banners',label:'Homepage banners',Icon:PanelsTopLeft,add:'Add banner'},
 {kind:'news',label:'News',Icon:Newspaper,add:'Add news'},
 {kind:'events',label:'Upcoming events',Icon:CalendarDays,add:'Add event'},
 {kind:'gallery',label:'Gallery photos',Icon:Images,add:'Add photo'},
 {kind:'partners',label:'Partners',Icon:Handshake,add:'Add partner'},
];
type Counts={total:number;published:number};
type Data={content:Record<string,Counts|null>;donations:{pending:number;verified:number;rejected:number;raised:number}|null;upcoming:ContentRow[];recent:DonationSubmission[]};
const ist=(v:string,opts:Intl.DateTimeFormatOptions)=>new Date(v).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',...opts});

function Dashboard(){
 const{db,user}=useAdmin();const[data,setData]=useState<Data|null>(null);const[refresh,setRefresh]=useState(0);const[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;setLoading(true);
  (async()=>{
   const content:Data['content']={};
   await Promise.all(kinds.map(async({kind})=>{const[all,pub]=await Promise.all([db.from(kind).select('id',{count:'exact',head:true}),db.from(kind).select('id',{count:'exact',head:true}).eq('is_published',true)]);content[kind]=all.error?null:{total:all.count||0,published:pub.count||0}}));
   const count=(status:string)=>db.from('donation_submissions').select('id',{count:'exact',head:true}).eq('status',status);
   const[p,v,r,amounts,recent,upcoming]=await Promise.all([count('pending'),count('verified'),count('rejected'),db.from('donation_submissions').select('amount').eq('status','verified').limit(10000),db.from('donation_submissions').select('*').order('created_at',{ascending:false}).limit(5),db.from('events').select('*').gte('starts_at',new Date().toISOString()).order('starts_at').limit(5)]);
   const donations=p.error?null:{pending:p.count||0,verified:v.count||0,rejected:r.count||0,raised:(amounts.data||[]).reduce((s,x:{amount:number})=>s+Number(x.amount||0),0)};
   if(active){setData({content,donations,upcoming:(upcoming.data as ContentRow[])||[],recent:(recent.data as DonationSubmission[])||[]});setLoading(false)}
  })().catch(()=>{if(active)setLoading(false)});
  return()=>{active=false}},[db,refresh]);

 const hour=Number(new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',hour12:false}));
 const greet=hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';
 const d=data?.donations;
 return <>
  <section className="adm-welcome"><div><h2>{greet} 👋</h2><p>Signed in as {user.email}. Here’s what’s happening on STAR1 Kannada.</p></div><button className="cms-icon-button" aria-label="Refresh dashboard" disabled={loading} onClick={()=>setRefresh(x=>x+1)}><RefreshCw size={17} className={loading?'spin':''}/></button></section>

  <section className="adm-kpis">
   <article className="adm-kpi accent"><span className="adm-kpi-icon"><IndianRupee size={20}/></span><small>Verified donations</small><b>{d?'₹'+d.raised.toLocaleString('en-IN'):'—'}</b><p>{d?d.verified+' verified proofs':'Donation table not set up'}</p></article>
   <article className="adm-kpi"><span className="adm-kpi-icon"><Clock size={20}/></span><small>Awaiting review</small><b>{d?d.pending:'—'}</b><p>{d&&d.pending>0?<Link href="/admin/donations/">Review now<ArrowRight size={13}/></Link>:'All caught up'}</p></article>
   <article className="adm-kpi"><span className="adm-kpi-icon"><CalendarDays size={20}/></span><small>Upcoming events</small><b>{data?data.upcoming.length:'—'}</b><p>{data?.upcoming[0]?'Next: '+ist(data.upcoming[0].starts_at!,{day:'numeric',month:'short'}):'Nothing scheduled'}</p></article>
   <article className="adm-kpi"><span className="adm-kpi-icon"><Images size={20}/></span><small>Published items</small><b>{data?Object.values(data.content).reduce((s,c)=>s+(c?.published||0),0):'—'}</b><p>Across banners, news, events, gallery & partners</p></article>
  </section>

  <section className="adm-panel"><div className="adm-panel-head"><h3>Website content</h3><span>Published vs drafts</span></div>
   <div className="adm-content-grid">{kinds.map(({kind,label,Icon,add})=>{const c=data?.content[kind];const pct=c&&c.total?Math.round(c.published/c.total*100):0;return <Link key={kind} className="adm-content-card" href={'/admin/'+kind+'/'}>
    <div className="adm-content-top"><span className="adm-kpi-icon"><Icon size={18}/></span><ArrowRight size={16}/></div>
    <h4>{label}</h4>
    {c===null?<p className="cms-muted">Table not set up</p>:<><p><b>{c?.total??'—'}</b> total · {c?.published??0} live · {c?(c.total-c.published):0} drafts</p><div className="adm-bar"><i style={{width:pct+'%'}}/></div></>}
    <span className="adm-content-add"><Plus size={13}/>{add}</span>
   </Link>})}</div>
  </section>

  <div className="adm-two">
   <section className="adm-panel"><div className="adm-panel-head"><h3>Recent donation proofs</h3><Link href="/admin/donations/">View all<ArrowRight size={14}/></Link></div>
    {!data?<p className="cms-muted">Loading…</p>:!d?<p className="cms-muted">Run <code>supabase/donation-proofs.sql</code> to enable donation proofs.</p>:!data.recent.length?<div className="adm-empty-mini"><ShieldCheck size={26}/><p>No submissions yet.</p></div>:
    <ul className="adm-list">{data.recent.map(r=><li key={r.id}><span className="adm-avatar small">{r.donor_name[0]?.toUpperCase()}</span><div><b>{r.donor_name}</b><small>{ist(r.created_at,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})} · {r.transaction_ref}</small></div><strong>₹{Number(r.amount).toLocaleString('en-IN')}</strong><span className={'proof-status '+r.status}>{r.status}</span></li>)}</ul>}
   </section>
   <section className="adm-panel"><div className="adm-panel-head"><h3>Coming up</h3><Link href="/admin/events/">Manage events<ArrowRight size={14}/></Link></div>
    {!data?<p className="cms-muted">Loading…</p>:!data.upcoming.length?<div className="adm-empty-mini"><CalendarDays size={26}/><p>No upcoming events. <Link href="/admin/events/">Add one</Link></p></div>:
    <ul className="adm-list">{data.upcoming.map(e=><li key={e.id}><span className="adm-date"><b>{ist(e.starts_at!,{day:'numeric'})}</b>{ist(e.starts_at!,{month:'short'})}</span><div><b>{titleOf(e)}</b><small>{ist(e.starts_at!,{hour:'numeric',minute:'2-digit'})}{e.venue_en?' · '+e.venue_en:''}</small></div><span className={'proof-status '+(e.is_published?'verified':'pending')}>{e.is_published?'Live':'Draft'}</span></li>)}</ul>}
   </section>
  </div>
 </>;
}

export default Dashboard;
