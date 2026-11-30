import type {Metadata} from 'next';
import AdminDashboard from './dashboard';
export const metadata:Metadata={title:'STAR1 Kannada | Admin dashboard',robots:{index:false,follow:false}};
export default function AdminPage(){return <AdminDashboard/>;}
