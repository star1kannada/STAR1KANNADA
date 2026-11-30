'use client';
import {useEffect,useState} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';
import {getSupabase} from './supabase';
import {DONATION_PAYEE,DONATION_UPI} from './donations';

/** One row in public.payment_settings (id = 1), edited from /admin/payments/. */
export type PaymentSettings={
 upi_id:string;payee_name:string;qr_url:string;qr_path:string|null;
 bank_name:string;account_name:string;account_number:string;ifsc:string;branch:string;
 entry_gate_enabled:boolean;entry_min_amount:number;
 /** How often a visitor is asked: every new visit, once a day, or only once per device. */
 entry_repeat:EntryRepeat;
};
export type EntryRepeat='visit'|'daily'|'once';

/** Used until Supabase answers, or if the payment_settings table has not been created yet. */
export const DEFAULT_PAYMENT_SETTINGS:PaymentSettings={
 upi_id:DONATION_UPI,payee_name:DONATION_PAYEE,qr_url:'/donations/upi-qr.png',qr_path:null,
 bank_name:'HDFC BANK',account_name:'RAASAA KANNADA AND KALA SAMSKRUTI CHARITABLE TRUST (R)',account_number:'50200067213120',ifsc:'HDFC0002011',branch:'',
 entry_gate_enabled:true,entry_min_amount:5,entry_repeat:'visit',
};

export const PAYMENT_COLUMNS='upi_id,payee_name,qr_url,qr_path,bank_name,account_name,account_number,ifsc,branch,entry_gate_enabled,entry_min_amount,entry_repeat';

export function normalizeSettings(row:Partial<PaymentSettings>|null|undefined):PaymentSettings{
 if(!row)return DEFAULT_PAYMENT_SETTINGS;
 const d=DEFAULT_PAYMENT_SETTINGS;
 return {upi_id:row.upi_id||d.upi_id,payee_name:row.payee_name||d.payee_name,qr_url:row.qr_url||d.qr_url,qr_path:row.qr_path??null,
  bank_name:row.bank_name??d.bank_name,account_name:row.account_name??d.account_name,account_number:row.account_number??d.account_number,ifsc:row.ifsc??d.ifsc,branch:row.branch??'',
  entry_gate_enabled:row.entry_gate_enabled??d.entry_gate_enabled,entry_min_amount:Number(row.entry_min_amount)>0?Number(row.entry_min_amount):d.entry_min_amount,
  entry_repeat:row.entry_repeat==='daily'||row.entry_repeat==='once'?row.entry_repeat:'visit'};
}

/** Reads the settings row; falls back to the older column list if entry_repeat has not been added yet. */
export async function fetchSettingsRow(db:SupabaseClient){
 const first=await db.from('payment_settings').select(PAYMENT_COLUMNS).eq('id',1).maybeSingle();
 if(first.error&&/entry_repeat/.test(first.error.message))return db.from('payment_settings').select(PAYMENT_COLUMNS.replace(',entry_repeat','')).eq('id',1).maybeSingle();
 return first;
}

let memo:Promise<PaymentSettings>|null=null;
export function loadPaymentSettings(){
 if(memo)return memo;
 const db=getSupabase();
 if(!db)return Promise.resolve(DEFAULT_PAYMENT_SETTINGS);
 memo=Promise.race([
  fetchSettingsRow(db).then(({data,error})=>error?DEFAULT_PAYMENT_SETTINGS:normalizeSettings(data as Partial<PaymentSettings>)),
  new Promise<PaymentSettings>(r=>setTimeout(()=>r(DEFAULT_PAYMENT_SETTINGS),6000)),
 ]).catch(()=>DEFAULT_PAYMENT_SETTINGS);
 return memo;
}

/** Returns [settings, ready]. `ready` turns true once the admin-managed values have loaded (or failed). */
export function usePaymentSettings():[PaymentSettings,boolean]{
 const[state,setState]=useState<[PaymentSettings,boolean]>([DEFAULT_PAYMENT_SETTINGS,false]);
 useEffect(()=>{let alive=true;loadPaymentSettings().then(s=>{if(alive)setState([s,true])});return()=>{alive=false}},[]);
 return state;
}
