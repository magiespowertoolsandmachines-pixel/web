import type {Metadata} from 'next';import {CustomerAccount} from '../../../components/CustomerAccount';
export const metadata:Metadata={title:'Login',robots:{index:false,follow:false}};
export default function P(){return <CustomerAccount initialMode="signin"/>}
