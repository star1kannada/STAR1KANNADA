import type {Metadata} from 'next';
import PaymentSettingsPage from './settings';
export const metadata:Metadata={title:'STAR1 Kannada | QR & bank details',robots:{index:false,follow:false}};
export default function Page(){return <PaymentSettingsPage/>;}
