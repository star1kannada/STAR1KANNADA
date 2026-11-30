import type {ReactNode} from 'react';
import AdminFrame from './admin-frame';
import './admin.css';
export default function AdminLayout({children}:{children:ReactNode}){return <AdminFrame>{children}</AdminFrame>;}
