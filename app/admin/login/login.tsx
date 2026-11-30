'use client';
import {useEffect,useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowRight,Eye,EyeOff,LoaderCircle,Lock,LogOut,Mail,ShieldAlert,ShieldCheck} from 'lucide-react';
import {useAdminAuth} from '../auth';
import {AdminSplash} from '../shell';
import '../admin.css';

export default function AdminLogin(){
 const{db,status,user,signOut}=useAdminAuth();const router=useRouter();
 const[email,setEmail]=useState('');const[password,setPassword]=useState('');const[show,setShow]=useState(false);const[busy,setBusy]=useState(false);const[error,setError]=useState('');
 // After signing in, always open the dashboard.
 useEffect(()=>{if(status==='ok')router.replace('/admin/')},[status,router]);
 async function signIn(e:FormEvent){e.preventDefault();if(!db)return;setError('');setBusy(true);try{const{error}=await db.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;setPassword('')}catch(err){setError(err instanceof Error?err.message:'Sign in failed. Please try again.')}finally{setBusy(false)}}
 if(status==='loading'||status==='ok')return <AdminSplash text={status==='ok'?'Opening your dashboard…':'Checking your session…'}/>;

 return <div className="adm-login">
  <section className="adm-login-art" aria-hidden="true">
   <img src="/logo-web.png" alt=""/>
   <div><span>STAR1 KANNADA · ADMIN</span><h2>Your stories,<br/><em>one workspace.</em></h2><p>Publish banners, schedule events, curate the gallery and review donations — all from one place.</p></div>
   <ul><li>Homepage banners</li><li>Events & gallery</li><li>Donation proofs</li></ul>
  </section>
  <section className="adm-login-panel">
   <div className="adm-login-card">
    <div className="adm-login-icon"><ShieldCheck size={22}/></div>
    {status==='unconfigured'?<>
     <h1>Setup required</h1><p className="adm-login-sub">Supabase is not connected yet, so sign-in is unavailable.</p>
     <ol className="adm-setup-list"><li>Run <code>supabase/admin-all-in-one.sql</code> in the Supabase SQL Editor.</li><li>Fill in <code>.env.local</code> using <code>.env.example</code>.</li><li>Create your Auth user and run the admin-role UPDATE at the end of that SQL file.</li><li>Restart locally, or rebuild and deploy.</li></ol>
    </>:status==='denied'?<>
     <h1>Access denied</h1><p className="adm-login-sub"><ShieldAlert size={15}/> {user?.email} is not an administrator. Ask the project owner to grant the admin role.</p>
     <button className="cms-button adm-wide" onClick={()=>void signOut()}><LogOut size={16}/>Sign out and use another account</button>
    </>:<>
     <h1>Welcome back</h1><p className="adm-login-sub">Sign in with your administrator account.</p>
     <form onSubmit={signIn}>
      <label>Email address<span className="adm-input"><Mail size={17}/><input type="email" autoComplete="username" required autoFocus placeholder="admin@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></span></label>
      <label>Password<span className="adm-input"><Lock size={17}/><input type={show?'text':'password'} autoComplete="current-password" required placeholder="••••••••" value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
      {error&&<p className="cms-feedback error" role="alert">{error}</p>}
      <button className="cms-button adm-wide" disabled={busy}>{busy?<LoaderCircle className="spin" size={17}/>:null}{busy?'Signing in…':'Sign in'}{!busy&&<ArrowRight size={16}/>}</button>
     </form>
    </>}
    <p className="adm-login-foot">Authorised staff only · <a href="/">Back to website</a></p>
   </div>
  </section>
 </div>;
}
