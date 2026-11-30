'use client';
import {createContext,useContext,useEffect,useState} from 'react';
import type {SupabaseClient,User} from '@supabase/supabase-js';
import {getSupabase,supabaseConfigured} from '../../lib/supabase';

export type AdminStatus='unconfigured'|'loading'|'signed-out'|'denied'|'ok';
// Remembered across admin page switches so the access check does not flash on every navigation.
let cache:{status:AdminStatus;user:User|null}|null=null;

/** Single source of truth for "who is signed in and are they an admin?". */
export function useAdminAuth(){
 const db=getSupabase();
 const[status,setStatusRaw]=useState<AdminStatus>(cache?.status??(supabaseConfigured?'loading':'unconfigured'));
 const[user,setUserRaw]=useState<User|null>(cache?.user??null);
 const setStatus=(s:AdminStatus)=>{setStatusRaw(s);if(s!=='loading')cache={status:s,user:cache?.user??null}};
 const setUser=(u:User|null)=>{setUserRaw(u);cache={status:cache?.status??'loading',user:u}};
 useEffect(()=>{
  if(!db)return;
  let active=true;
  // getUser() validates the token with Supabase, so a stale or forged local session is not trusted.
  const check=async()=>{const{data,error}=await db.auth.getUser();if(!active)return;const u=error?null:data.user;setUser(u);setStatus(!u?'signed-out':u.app_metadata?.role==='admin'?'ok':'denied')};
  void check();
  const{data}=db.auth.onAuthStateChange(event=>{if(!active)return;if(event==='SIGNED_OUT'){setUser(null);setStatus('signed-out')}else if(event==='SIGNED_IN'||event==='USER_UPDATED'){void check()}});
  return()=>{active=false;data.subscription.unsubscribe()};
 },[db]);
 const signOut=async()=>{if(!db)return;await db.auth.signOut();setUser(null);setStatus('signed-out')};
 return {db,status,user,signOut};
}

type Ctx={db:SupabaseClient;user:User;signOut:()=>Promise<void>};
export const AdminContext=createContext<Ctx|null>(null);
export function useAdmin(){const ctx=useContext(AdminContext);if(!ctx)throw new Error('useAdmin must be used inside <AdminShell>');return ctx}

