'use client';
import {useEffect,useState,type FormEvent} from 'react';
import {Check,Landmark,LoaderCircle,QrCode,Save,Upload,DoorOpen} from 'lucide-react';
import {IMAGE_TYPES,MAX_IMAGE_SIZE,MEDIA_BUCKET} from '../../../lib/cms-types';
import {DEFAULT_PAYMENT_SETTINGS,PAYMENT_COLUMNS,fetchSettingsRow,normalizeSettings,type EntryRepeat,type PaymentSettings} from '../../../lib/payment-settings';
import {useAdmin} from '../auth';
import {ENTRY_GATE_ACTIVE} from '../../../components/entry-gate';

type Form=Omit<PaymentSettings,'entry_min_amount'>&{entry_min_amount:string};
const toForm=(s:PaymentSettings):Form=>({...s,entry_min_amount:String(s.entry_min_amount)});

export default function PaymentSettingsPage(){
 const{db}=useAdmin();
 const[form,setForm]=useState<Form>(toForm(DEFAULT_PAYMENT_SETTINGS));const[loading,setLoading]=useState(true);const[missing,setMissing]=useState(false);
 const[file,setFile]=useState<File|null>(null);const[preview,setPreview]=useState('');const[busy,setBusy]=useState(false);const[error,setError]=useState('');const[notice,setNotice]=useState('');
 useEffect(()=>{let alive=true;fetchSettingsRow(db).then(({data,error})=>{if(!alive)return;setLoading(false);if(error){setMissing(true);setError('The payment_settings table was not found. Run supabase/payment-settings.sql in the Supabase SQL Editor, then refresh. ('+error.message+')');return}setForm(toForm(normalizeSettings(data as Partial<PaymentSettings>)))});return()=>{alive=false}},[db]);
 useEffect(()=>{if(!file){setPreview('');return}const u=URL.createObjectURL(file);setPreview(u);return()=>URL.revokeObjectURL(u)},[file]);
 const set=<K extends keyof Form>(k:K,v:Form[K])=>{setForm(f=>({...f,[k]:v}));setNotice('')};
 function choose(f:File|undefined){setError('');setFile(null);if(!f)return;if(!IMAGE_TYPES.includes(f.type)){setError('Choose a JPG, PNG, WebP or AVIF image for the QR code.');return}if(f.size>MAX_IMAGE_SIZE){setError('QR image must be 5 MB or smaller.');return}setFile(f)}

 async function save(e:FormEvent){e.preventDefault();setError('');setNotice('');
  const upi=form.upi_id.trim(),ifsc=form.ifsc.trim().toUpperCase(),acct=form.account_number.replace(/\s/g,''),min=Number(form.entry_min_amount);
  if(!/^[A-Za-z0-9._-]{2,256}@[A-Za-z]{2,64}$/.test(upi)){setError('Enter a valid UPI ID, e.g. name@bank.');return}
  if(!form.payee_name.trim()){setError('Enter the UPI recipient name.');return}
  if(acct&&!/^\d{6,20}$/.test(acct)){setError('Account number should be 6–20 digits.');return}
  if(ifsc&&!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)){setError('IFSC should look like HDFC0002011 (11 characters).');return}
  if(!Number.isFinite(min)||min<1||min>100000){setError('Minimum entry amount must be between ₹1 and ₹1,00,000.');return}
  setBusy(true);let uploaded:string|null=null;
  try{
   const payload:Record<string,unknown>={id:1,upi_id:upi,payee_name:form.payee_name.trim(),bank_name:form.bank_name.trim(),account_name:form.account_name.trim(),account_number:acct,ifsc,branch:form.branch.trim(),entry_gate_enabled:form.entry_gate_enabled,entry_min_amount:Math.round(min*100)/100,entry_repeat:form.entry_repeat,qr_url:form.qr_url,qr_path:form.qr_path,updated_at:new Date().toISOString()};
   if(file){const ext:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'};uploaded=`payments/qr-${crypto.randomUUID()}.${ext[file.type]}`;const up=await db.storage.from(MEDIA_BUCKET).upload(uploaded,file,{upsert:false,contentType:file.type});if(up.error)throw up.error;payload.qr_url=db.storage.from(MEDIA_BUCKET).getPublicUrl(uploaded).data.publicUrl;payload.qr_path=uploaded}
   const{data,error}=await db.from('payment_settings').upsert(payload).select(PAYMENT_COLUMNS).single();if(error)throw /entry_repeat/.test(error.message)?new Error('Please run the latest supabase/payment-settings.sql once more (it adds the “Ask visitors again” option), then save again.'):error;
   if(uploaded&&form.qr_path&&form.qr_path!==uploaded)await db.storage.from(MEDIA_BUCKET).remove([form.qr_path]);
   setForm(toForm(normalizeSettings(data as Partial<PaymentSettings>)));setFile(null);setNotice('Saved. The donate page and the entry popup now use these details.');
  }catch(err){if(uploaded)await db.storage.from(MEDIA_BUCKET).remove([uploaded]);setError(err instanceof Error?err.message:typeof err==='object'&&err&&'message' in err?String((err as {message:string}).message):'Could not save settings.')}
  finally{setBusy(false)}
 }

 if(loading)return <div className="cms-loading"><LoaderCircle className="spin"/>Loading payment settings…</div>;
 return <form className="pay-settings" onSubmit={save}>
  <div className="cms-heading"><p>These details appear on the Donate page and in the “donate to enter” popup when someone opens the website. Check every digit before saving.</p><div><button className="cms-button" disabled={busy||missing}>{busy?<LoaderCircle className="spin" size={16}/>:<Save size={16}/>}{busy?'Saving…':'Save changes'}</button></div></div>
  {error&&<div className="cms-feedback error" role="alert">{error}</div>}{notice&&<div className="cms-feedback success" role="status"><Check size={15}/> {notice}</div>}
  <fieldset disabled={busy||missing} className="pay-grid">
   <section className="adm-panel">
    <div className="adm-panel-head"><h3><QrCode size={17}/> UPI & QR code</h3></div>
    <div className="pay-qr">
     <div className="pay-qr-img">{preview||form.qr_url?<img src={preview||form.qr_url} alt="UPI QR code preview"/>:<QrCode size={40}/>}</div>
     <div className="pay-qr-side">
      <label className="pay-upload"><Upload size={16}/>{preview?'Change selected image':'Upload new QR image'}<input type="file" accept={IMAGE_TYPES.join(',')} onChange={e=>choose(e.target.files?.[0])}/></label>
      <small className="cms-muted">PNG or JPG, up to 5 MB. Scan it with your phone after saving to make sure it opens the right account.</small>
      {preview&&<small className="pay-pending">New image selected — click “Save changes” to publish it.</small>}
     </div>
    </div>
    <div className="cms-form-grid">
     <label>UPI ID *<input required value={form.upi_id} placeholder="name@bank" onChange={e=>set('upi_id',e.target.value)}/></label>
     <label>UPI recipient name *<input required value={form.payee_name} onChange={e=>set('payee_name',e.target.value)}/></label>
    </div>
   </section>
   <section className="adm-panel">
    <div className="adm-panel-head"><h3><Landmark size={17}/> Bank transfer details</h3></div>
    <div className="cms-form-grid">
     <label>Bank name<input value={form.bank_name} placeholder="HDFC BANK" onChange={e=>set('bank_name',e.target.value)}/></label>
     <label>Branch (optional)<input value={form.branch} onChange={e=>set('branch',e.target.value)}/></label>
     <label className="wide">Account holder name<input value={form.account_name} onChange={e=>set('account_name',e.target.value)}/></label>
     <label>Account number<input inputMode="numeric" value={form.account_number} onChange={e=>set('account_number',e.target.value)}/></label>
     <label>IFSC code<input value={form.ifsc} maxLength={11} style={{textTransform:'uppercase'}} onChange={e=>set('ifsc',e.target.value)}/></label>
    </div>
   </section>
   <section className="adm-panel pay-wide">
    <div className="adm-panel-head"><h3><DoorOpen size={17}/> “Donate to enter” popup</h3></div>
    {!ENTRY_GATE_ACTIVE&&<div className="cms-feedback error" role="status">The popup is currently switched off in the website code, so visitors go straight into the site. These settings take effect once it is switched back on (<code>ENTRY_GATE_ACTIVE</code> in components/entry-gate.tsx).</div>}
    <div className="cms-form-grid">
     <label className="cms-checkbox"><input type="checkbox" checked={form.entry_gate_enabled} onChange={e=>set('entry_gate_enabled',e.target.checked)}/>Show the popup when visitors open the website</label>
     <label>Minimum amount to enter (₹)<input type="number" min={1} max={100000} step={1} value={form.entry_min_amount} onChange={e=>set('entry_min_amount',e.target.value)}/></label>
     <label className="wide">Ask visitors again<select value={form.entry_repeat} onChange={e=>set('entry_repeat',e.target.value as EntryRepeat)}><option value="visit">Every time they open the website (new visit)</option><option value="daily">Once every 24 hours</option><option value="once">Only once per device</option></select></label>
    </div>
    <p className="cms-muted">Moving between pages never shows the popup again within the same visit. Changes show on the website after a page refresh.</p>
   </section>
  </fieldset>
 </form>;
}
