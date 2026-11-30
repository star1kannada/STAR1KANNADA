'use client';
import type {ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import AdminShell from './shell';
/** Login renders on its own; every other admin route shares one persistent shell. */
export default function AdminFrame({children}:{children:ReactNode}){
 const pathname=usePathname()||'';
 if(pathname.startsWith('/admin/login'))return <>{children}</>;
 return <AdminShell>{children}</AdminShell>;
}
