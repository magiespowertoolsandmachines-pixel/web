import type {Metadata} from 'next';import {CustomerAccount} from '../../../components/CustomerAccount';
export const metadata:Metadata={title:'My profile',robots:{index:false,follow:false}};
export default function P(){return <CustomerAccount initialTab="details"/>}
