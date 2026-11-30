'use client';
import {useState,type FormEvent} from 'react';
import {Check,Copy,Eye,EyeOff,KeyRound,LoaderCircle,Lock,Mail,ShieldCheck,X,CalendarClock,Fingerprint} from 'lucide-react';
import {useAdmin} from '../auth';

const rules=[
 {label:'10+ characters',test:(p:string)=>p.length>=10},
 {label:'A letter',test:(p:string)=>/[A-Za-z]/.test(p)},
 {label:'A number',test:(p:string)=>/\d/.test(p)},
 {label:'A symbol (@ # ! …)',test:(p:string)=>/[^A-Za-z0-9]/.test(p)},
];
const strengthLabel=['Too weak','Weak','Fair','Good','Strong'];

function PasswordField({label,value,onChange,autoComplete,disabled,hint}:{label:string;value:string;onChange:(v:string)=>void;autoComplete:string;disabled:boolean;hint?:React.ReactNode}){
 const[show,setShow]=useState(false);
 return <label className="acct-field"><span>{label}</span>
  <span className="acct-input"><Lock size={16}/><input type={show?'text':'password'} autoComplete={autoComplete} required value={value} disabled={disabled} onChange={e=>onChange(e.target.value)}/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={16}/>:<Eye size={16}/>}</button></span>
  {hint}
 </label>;
}

export default function AccountSettings(){
 const{db,user}=useAdmin();
 const[current,setCurrent]=useState('');const[next,setNext]=useState('');const[confirm,setConfirm]=useState('');
 const[busy,setBusy]=useState(false);const[error,setError]=useState('');const[notice,setNotice]=useState('');const[copied,setCopied]=useState(false);
 const passed=rules.filter(r=>r.test(next)).length;const ok=passed===rules.length;const match=next.length>0&&next===confirm;
 const score=next?Math.min(4,passed+(next.length>=14?1:0)-(ok?0:1)):0;
 const fmt=(v?:string|null)=>v?new Date(v).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}):'—';

 async function save(e:FormEvent){e.preventDefault();setError('');setNotice('');
  if(!ok){setError('The new password does not meet all the requirements.');return}
  if(!match){setError('The new password and confirmation do not match.');return}
  if(next===current){setError('Choose a password different from your current one.');return}
  if(!user.email){setError('This account has no email address.');return}
  setBusy(true);
  try{
   // Confirm the current password first, so an unattended signed-in browser cannot change it.
   const check=await db.auth.signInWithPassword({email:user.email,password:current});
   if(check.error)throw new Error('Your current password is incorrect.');
   const{error}=await db.auth.updateUser({password:next});
   if(error)throw error;
   setCurrent('');setNext('');setConfirm('');
   setNotice('Password updated. Use the new password the next time you sign in.');
  }catch(err){setError(err instanceof Error?err.message:'Password could not be changed.')}
  finally{setBusy(false)}
 }
 async function copyId(){try{await navigator.clipboard.writeText(user.id);setCopied(true);setTimeout(()=>setCopied(false),1600)}catch{}}

 return <div className="acct">
  <section className="acct-hero">
   <span className="acct-avatar">{(user.email||'A')[0].toUpperCase()}</span>
   <div className="acct-hero-text"><h2>{user.email}</h2><p><ShieldCheck size={14}/>Administrator · STAR1 Kannada</p></div>
   <div className="acct-hero-meta"><span><small>Last sign-in</small>{fmt(user.last_sign_in_at)}</span><span><small>Member since</small>{fmt(user.created_at)}</span></div>
  </section>

  <div className="acct-grid">
   <section className="adm-panel acct-card">
    <header className="acct-card-head"><span className="acct-icon"><KeyRound size={18}/></span><div><h3>Change password</h3><p>You’ll need your current password to confirm it’s you.</p></div></header>
    {error&&<div className="cms-feedback error" role="alert">{error}</div>}
    {notice&&<div className="cms-feedback success" role="status"><Check size={15}/> {notice}</div>}
    <form onSubmit={save} className="acct-form">
     <PasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" disabled={busy}/>
     <div className="acct-divider"/>
     <PasswordField label="New password" value={next} onChange={setNext} autoComplete="new-password" disabled={busy} hint={<>
      <span className="acct-meter" data-score={score} aria-hidden="true"><i/><i/><i/><i/></span>
      <span className="acct-meter-label">{next?strengthLabel[score]:'Enter a new password'}</span>
     </>}/>
     <ul className="acct-rules">{rules.map(r=>{const pass=r.test(next);return <li key={r.label} className={pass?'pass':''}>{pass?<Check size={13}/>:<X size={13}/>}{r.label}</li>})}</ul>
     <PasswordField label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" disabled={busy} hint={confirm?<small className={match?'acct-good':'acct-bad'}>{match?<><Check size={13}/>Passwords match</>:<><X size={13}/>Passwords do not match</>}</small>:null}/>
     <button className="cms-button acct-submit" disabled={busy||!ok||!match||!current}>{busy?<LoaderCircle className="spin" size={16}/>:<KeyRound size={16}/>}{busy?'Updating…':'Update password'}</button>
    </form>
   </section>

   <div className="acct-side">
    <section className="adm-panel acct-card">
     <header className="acct-card-head"><span className="acct-icon"><Fingerprint size={18}/></span><div><h3>Account details</h3><p>Your sign-in identity.</p></div></header>
     <dl className="acct-dl">
      <div><dt><Mail size={14}/>Email</dt><dd>{user.email}</dd></div>
      <div><dt><ShieldCheck size={14}/>Role</dt><dd><span className="proof-status verified">Admin</span></dd></div>
      <div><dt><CalendarClock size={14}/>Last sign-in</dt><dd>{fmt(user.last_sign_in_at)}</dd></div>
      <div><dt><Fingerprint size={14}/>User ID</dt><dd className="acct-id"><code>{user.id}</code><button type="button" onClick={copyId} aria-label="Copy user ID">{copied?<Check size={14}/>:<Copy size={14}/>}</button></dd></div>
     </dl>
     <p className="acct-note">To change the sign-in email, run <code>supabase/change-admin-email.sql</code> in the Supabase SQL Editor (it uses this User ID).</p>
    </section>
    <section className="acct-tips">
     <h4><ShieldCheck size={16}/>Password tips</h4>
     <ul><li>Use a short phrase with numbers and symbols.</li><li>Avoid the site name, phone numbers or the year.</li><li>Don’t reuse a password from another website.</li><li>Sign out on shared computers.</li></ul>
    </section>
   </div>
  </div>
 </div>;
}
