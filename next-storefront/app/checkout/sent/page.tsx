import type {Metadata} from 'next';import {WhatsappSent} from '../../../components/Checkout';
export const metadata:Metadata={title:'Order sent',robots:{index:false,follow:false}};
export default function Sent(){return <WhatsappSent/>}
