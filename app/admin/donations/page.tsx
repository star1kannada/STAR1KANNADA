import type {Metadata} from 'next';
import DonationReview from './review';
export const metadata:Metadata={title:'STAR1 Kannada | Donation proofs',robots:{index:false,follow:false}};
export default function Page(){return <DonationReview/>;}
