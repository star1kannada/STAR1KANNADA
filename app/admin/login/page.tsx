import type {Metadata} from 'next';
import AdminLogin from './login';
export const metadata:Metadata={title:'STAR1 Kannada | Admin login',robots:{index:false,follow:false}};
export default function Page(){return <AdminLogin/>;}
