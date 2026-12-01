'use client';
import {useEffect,useState,type FormEvent} from 'react';
import {usePathname} from 'next/navigation';
import {ArrowLeft,ArrowRight,ArrowUpRight,Check,ChevronDown,Copy,Heart,QrCode,ShieldCheck} from 'lucide-react';
import {useSiteLanguage} from '../lib/use-site-language';
import {donationLink} from '../lib/donations';
import {usePaymentSettings,type EntryRepeat} from '../lib/payment-settings';

const PASS_KEY='star1-entry-pass';        // localStorage: last entry (for "daily" / "once")
const SESSION_KEY='star1-entry-session';  // sessionStorage: entered during this visit
const PRESET_STEPS=[11,21,51,101,251,501];
// Pages that stay open without the entry pass.
const OPEN_PATHS=['/donate','/admin'];
// Master switch. false = popup is hidden for everyone and the site opens directly
// (the admin "Show the popup" setting is ignored). Set back to true to bring it back.
export const ENTRY_GATE_ACTIVE=false;

function hasPass(repeat:EntryRepeat){
 try{
  if(sessionStorage.getItem(SESSION_KEY))return true;
  if(repeat==='visit')return false;
  const raw=localStorage.getItem(PASS_KEY);if(!raw)return false;
  if(repeat==='once')return true;
  const at=Date.parse(JSON.parse(raw).at);return Number.isFinite(at)&&Date.now()-at<24*60*60*1000;
 }catch{return false}
}

export default function EntryGate(){
 const pathname=usePathname()||'/';
 const{kn,setKn,t}=useSiteLanguage();
 // QR, UPI ID, minimum amount, repeat rule and on/off switch are managed from /admin/payments/.
 const[pay,payReady]=usePaymentSettings();
 const MIN=pay.entry_min_amount;
 const presets=[MIN,...PRESET_STEPS.filter(v=>v>MIN)].slice(0,6);
 const[open,setOpen]=useState(false);
 const[step,setStep]=useState<1|2>(1);
 const[amount,setAmount]=useState('11');
 const[utr,setUtr]=useState('');
 const[copied,setCopied]=useState(false);
 const[showQr,setShowQr]=useState(false);
 const[error,setError]=useState('');
 const[leaving,setLeaving]=useState(false);

 const exempt=OPEN_PATHS.some(p=>pathname===p||pathname.startsWith(p+'/'));
 useEffect(()=>{if(!ENTRY_GATE_ACTIVE||exempt||!payReady||!pay.entry_gate_enabled){setOpen(false);return}setOpen(!hasPass(pay.entry_repeat))},[exempt,payReady,pay.entry_gate_enabled,pay.entry_repeat]);
 useEffect(()=>{if(payReady&&Number(amount)<MIN)setAmount(String(MIN))},[payReady,MIN]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(!open)return;const prev=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=prev}},[open]);
 if(!open)return null;

 const value=Number(amount);
 const valid=Number.isFinite(value)&&value>=MIN;
 const rupees=(n:number)=>'₹'+n.toLocaleString('en-IN');
 const link=valid?donationLink(amount,'news',{upi:pay.upi_id,name:pay.payee_name}):'';

 function next(){if(!valid){setError(t(`Minimum amount is ${rupees(MIN)}.`,`ಕನಿಷ್ಠ ಮೊತ್ತ ${rupees(MIN)}.`));return}setError('');setStep(2)}
 function enter(e:FormEvent){e.preventDefault();const ref=utr.trim();if(!/^[A-Za-z0-9]{6,30}$/.test(ref)){setError(t('Enter the UTR / transaction ID from your payment app (6–30 letters or digits).','ನಿಮ್ಮ ಪಾವತಿ ಆ್ಯಪ್‌ನ UTR / ವಹಿವಾಟು ಸಂಖ್ಯೆ ನಮೂದಿಸಿ (6–30 ಅಕ್ಷರ/ಅಂಕಿ).'));return}
  try{const pass=JSON.stringify({amount:value,utr:ref,at:new Date().toISOString()});localStorage.setItem(PASS_KEY,pass);sessionStorage.setItem(SESSION_KEY,pass)}catch{}
  setLeaving(true);setTimeout(()=>setOpen(false),550)}
 async function copy(){try{await navigator.clipboard.writeText(pay.upi_id);setCopied(true);setTimeout(()=>setCopied(false),1800)}catch{}}

 return <div className={'eg'+(leaving?' leaving':'')} role="dialog" aria-modal="true" aria-labelledby="eg-title">
  <div className="eg-card">
   <aside className="eg-side">
    <div className="eg-side-top"><img src="/logo-web.png" alt="STAR1 Kannada"/><button type="button" className="eg-lang" onClick={()=>setKn(!kn)}>{kn?'English':'ಕನ್ನಡ'}</button></div>
    <span className="eg-kicker"><Heart size={12}/>{t('ENTRY PASS','ಪ್ರವೇಶ ಪಾಸ್')} · {rupees(MIN)}+</span>
    {step===1
     ?<h1 id="eg-title">{t('Support to','ಬೆಂಬಲಿಸಿ,')} <em>{t('step inside.','ಒಳಗೆ ಬನ್ನಿ.')}</em></h1>
     :<h1 id="eg-title">{t('Thank you for','ನಿಮ್ಮ ಬೆಂಬಲಕ್ಕೆ')} <em>{t('your support.','ಧನ್ಯವಾದಗಳು.')}</em></h1>}
    <p className="eg-lead">{step===1?t(`Donate ${rupees(MIN)} or more by UPI to enter STAR1 Kannada.`,`ಸ್ಟಾರ್1 ಕನ್ನಡ ಪ್ರವೇಶಿಸಲು UPI ಮೂಲಕ ${rupees(MIN)} ಅಥವಾ ಹೆಚ್ಚು ದೇಣಿಗೆ ನೀಡಿ.`):t('One last step — confirm your payment.','ಕೊನೆಯ ಹಂತ — ನಿಮ್ಮ ಪಾವತಿ ದೃಢೀಕರಿಸಿ.')}</p>
    <ol className="eg-steps" aria-label={t('Progress','ಪ್ರಗತಿ')}>
     <li className={step===1?'on':'done'}><span>{step>1?<Check size={12}/>:'1'}</span>{t('Pay','ಪಾವತಿ')}</li>
     <li className={step===2?'on':''}><span>2</span>{t('Confirm','ದೃಢೀಕರಣ')}</li>
     <li><span>3</span>{t('Enter','ಪ್ರವೇಶ')}</li>
    </ol>
   </aside>

   {step===1?<section className="eg-main">
    <div className="eg-scroll">
     <h2 className="eg-label">{t('Choose an amount','ಮೊತ್ತ ಆಯ್ಕೆಮಾಡಿ')}</h2>
     <div className="eg-chips" role="group" aria-label={t('Amount','ಮೊತ್ತ')}>
      {presets.map(v=><button type="button" key={v} aria-pressed={value===v} className={value===v?'on':''} onClick={()=>{setAmount(String(v));setError('')}}>{rupees(v)}</button>)}
     </div>
     <label className="eg-field"><span className="eg-field-label">{t('Or enter any amount','ಅಥವಾ ಯಾವುದೇ ಮೊತ್ತ')}</span><span className="eg-input"><b>₹</b><input type="number" inputMode="numeric" min={MIN} step="1" value={amount} onChange={e=>{setAmount(e.target.value);setError('')}}/></span></label>

     <div className={'eg-pay'+(showQr?' qr-open':'')}>
      <div className="eg-pay-row">
       <div><small>{t('Paying to','ಪಾವತಿ')}</small><b>{pay.payee_name}</b></div>
       <strong>{valid?rupees(value):'—'}</strong>
      </div>
      <div className="eg-upi"><code>{pay.upi_id}</code><button type="button" onClick={copy} aria-label={t('Copy UPI ID','UPI ಐಡಿ ನಕಲಿಸಿ')}>{copied?<><Check size={14}/>{t('Copied','ನಕಲಾಯಿತು')}</>:<><Copy size={14}/>{t('Copy','ನಕಲಿಸಿ')}</>}</button></div>
      <button type="button" className="eg-qr-toggle" aria-expanded={showQr} onClick={()=>setShowQr(v=>!v)}><QrCode size={16}/>{showQr?t('Hide QR code','QR ಮರೆಮಾಡಿ'):t('Show QR code to scan','ಸ್ಕ್ಯಾನ್‌ಗೆ QR ತೋರಿಸಿ')}<ChevronDown size={16}/></button>
      <div className="eg-qr"><img src={pay.qr_url} alt={t('UPI QR code for '+pay.upi_id,'UPI QR ಕೋಡ್ '+pay.upi_id)}/><p>{t('Scan with any UPI app and enter the amount.','ಯಾವುದೇ UPI ಆ್ಯಪ್‌ನಲ್ಲಿ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ ಮೊತ್ತ ನಮೂದಿಸಿ.')}</p></div>
     </div>
     {error&&<p className="eg-error" role="alert">{error}</p>}
     <a className="eg-more" href="/donate/">{t('Bank transfer or larger gift? Full donate page','ಬ್ಯಾಂಕ್ ವರ್ಗಾವಣೆ / ಹೆಚ್ಚಿನ ದೇಣಿಗೆ? ದೇಣಿಗೆ ಪುಟ')}<ArrowUpRight size={13}/></a>
    </div>
    <div className="eg-actions">
     <a className="eg-btn gold" href={link||undefined} aria-disabled={!link}><Heart size={17}/>{t('Pay','ಪಾವತಿಸಿ')} {valid?rupees(value):''} {t('with UPI','UPI ಮೂಲಕ')}</a>
     <button type="button" className="eg-btn ghost" onClick={next}>{t('I have paid','ನಾನು ಪಾವತಿಸಿದ್ದೇನೆ')}<ArrowRight size={17}/></button>
    </div>
   </section>
   :<form className="eg-main" onSubmit={enter}>
    <div className="eg-scroll">
     <div className="eg-paid"><span className="eg-paid-icon"><Check size={18}/></span><div><b>{rupees(value)}</b><small>{t('to','ಗೆ')} {pay.upi_id}</small></div></div>
     <label className="eg-field"><span className="eg-field-label">{t('UTR / Transaction ID','UTR / ವಹಿವಾಟು ಸಂಖ್ಯೆ')}</span><span className="eg-input"><input autoFocus autoComplete="off" maxLength={30} placeholder="e.g. 431298765432" value={utr} onChange={e=>{setUtr(e.target.value);setError('')}}/></span></label>
     <p className="eg-hint">{t('Find it in your UPI app under payment history → transaction details (usually 12 digits).','ನಿಮ್ಮ UPI ಆ್ಯಪ್‌ನ ಪಾವತಿ ಇತಿಹಾಸ → ವಹಿವಾಟು ವಿವರದಲ್ಲಿ ಸಿಗುತ್ತದೆ (ಸಾಮಾನ್ಯವಾಗಿ 12 ಅಂಕಿ).')}</p>
     <p className="eg-hint"><ShieldCheck size={14}/>{t('Payments are checked against our UPI records.','ಪಾವತಿಗಳನ್ನು ನಮ್ಮ UPI ದಾಖಲೆಗಳೊಂದಿಗೆ ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ.')}</p>
     {error&&<p className="eg-error" role="alert">{error}</p>}
    </div>
    <div className="eg-actions">
     <button type="submit" className="eg-btn gold">{t('Enter STAR1 Kannada','ಸ್ಟಾರ್1 ಕನ್ನಡ ಪ್ರವೇಶಿಸಿ')}<ArrowRight size={17}/></button>
     <button type="button" className="eg-btn ghost" onClick={()=>{setStep(1);setError('')}}><ArrowLeft size={17}/>{t('Back','ಹಿಂದೆ')}</button>
    </div>
   </form>}
  </div>
 </div>;
}
