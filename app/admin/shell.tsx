'use client';
import {useEffect,useState,type ReactNode} from 'react';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {ArrowUpRight,CalendarDays,Handshake,Images,LayoutDashboard,LoaderCircle,LogOut,Menu,PanelsTopLeft,ShieldAlert,ShieldCheck,Landmark,KeyRound,Newspaper,X} from 'lucide-react';
import {AdminContext,useAdminAuth} from './auth';
import './admin.css';

export type AdminSection='dashboard'|'events'|'banners'|'gallery'|'partners'|'news'|'donations'|'payments'|'account';
const groups:{label:string;items:{key:AdminSection;label:string;href:string;Icon:typeof CalendarDays;eyebrow:string}[]}[]=[
 {label:'Overview',items:[{key:'dashboard',label:'Dashboard',href:'/admin/',Icon:LayoutDashboard,eyebrow:'STAR1 / OVERVIEW'}]},
 {label:'Website content',items:[
  {key:'banners',label:'Homepage banners',href:'/admin/banners/',eyebrow:'STAR1 / WEBSITE CONTENT',Icon:PanelsTopLeft},
  {key:'news',label:'News',href:'/admin/news/',eyebrow:'STAR1 / WEBSITE CONTENT',Icon:Newspaper},
  {key:'events',label:'Upcoming events',href:'/admin/events/',eyebrow:'STAR1 / WEBSITE CONTENT',Icon:CalendarDays},
  {key:'gallery',label:'Gallery',href:'/admin/gallery/',eyebrow:'STAR1 / WEBSITE CONTENT',Icon:Images},
  {key:'partners',label:'Partners',href:'/admin/partners/',eyebrow:'STAR1 / WEBSITE CONTENT',Icon:Handshake},
 ]},
 {label:'Payments',items:[
  {key:'donations',label:'Donation proofs',href:'/admin/donations/',Icon:ShieldCheck,eyebrow:'STAR1 / PAYMENTS'},
  {key:'payments',label:'QR & bank details',href:'/admin/payments/',Icon:Landmark,eyebrow:'STAR1 / PAYMENTS'},
 ]},
 {label:'Account',items:[{key:'account',label:'Change password',href:'/admin/account/',Icon:KeyRound,eyebrow:'STAR1 / ACCOUNT'}]},
];

export function AdminSplash({text}:{text:string}){return <div className="adm-splash" role="status"><img src="/logo-web.png" alt=""/><LoaderCircle className="spin" size={22}/><span>{text}</span></div>}

/**
 * Rendered once by app/admin/layout.tsx, so it stays mounted while you switch admin pages.
 * Wraps every protected admin page. Nothing inside renders until Supabase confirms an admin
 * session; signed-out visitors are sent to the login page.
 */
const allItems=groups.flatMap(g=>g.items);
export default function AdminShell({children}:{children:ReactNode}){
 const{db,status,user,signOut}=useAdminAuth();
 const router=useRouter();const pathname=usePathname();
 const current=allItems.find(i=>i.href===pathname)||allItems[0];const active=current.key;const title=current.label;const eyebrow=current.eyebrow;
 const[menu,setMenu]=useState(false);const[leaving,setLeaving]=useState(false);
 useEffect(()=>{if(status==='signed-out'||status==='unconfigured')router.replace('/admin/login/')},[status,router,pathname]);
 useEffect(()=>{setMenu(false)},[pathname]);

 if(status==='loading')return <AdminSplash text="Checking your access…"/>;
 if(status==='signed-out'||status==='unconfigured'||!db||!user)return <AdminSplash text="Redirecting to sign in…"/>;
 if(status==='denied')return <div className="adm-splash denied"><ShieldAlert size={34}/><h1>Administrator access required</h1><p>{user.email} is signed in but does not have the admin role. Ask the project owner to grant access, then sign in again.</p><button className="cms-button" onClick={()=>void signOut()}><LogOut size={15}/>Sign out</button></div>;

 const logout=async()=>{setLeaving(true);await signOut();router.replace('/admin/login/')};
 return <AdminContext.Provider value={{db,user,signOut}}>
  <div className="adm">
   <aside className={'adm-sidebar'+(menu?' open':'')}>
    <Link className="adm-brand" href="/admin/"><img src="/logo-web.png" alt=""/><span>STAR1 Kannada<small>Admin workspace</small></span></Link>
    <button className="adm-close" aria-label="Close menu" onClick={()=>setMenu(false)}><X size={20}/></button>
    <nav aria-label="Admin sections">{groups.map(g=><div key={g.label} className="adm-group"><span>{g.label}</span>{g.items.map(({key,label,href,Icon})=><Link key={key} href={href} className={active===key?'active':''} aria-current={active===key?'page':undefined}><Icon size={18}/>{label}</Link>)}</div>)}</nav>
    <div className="adm-sidebar-foot">
     <a className="adm-site-link" href="/" target="_blank" rel="noopener noreferrer">View website<ArrowUpRight size={15}/></a>
     <div className="adm-user"><span className="adm-avatar">{(user.email||'A')[0].toUpperCase()}</span><div><b>Administrator</b><small title={user.email}>{user.email}</small></div><button aria-label="Sign out" title="Sign out" disabled={leaving} onClick={()=>void logout()}><LogOut size={17}/></button></div>
    </div>
   </aside>
   {menu&&<div className="adm-scrim" onClick={()=>setMenu(false)}/>}
   <div className="adm-body">
    <header className="adm-topbar"><button className="adm-burger" aria-label="Open menu" onClick={()=>setMenu(true)}><Menu size={20}/></button><div><span>{eyebrow}</span><h1>{title}</h1></div><button className="cms-button secondary adm-topbar-out" disabled={leaving} onClick={()=>void logout()}><LogOut size={15}/>Sign out</button></header>
    <main className="adm-content">{children}</main>
   </div>
  </div>
 </AdminContext.Provider>;
}
