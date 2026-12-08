import type {Metadata} from 'next';import {CustomerAccount} from '../../../components/CustomerAccount';
export const metadata:Metadata={title:'Set password',robots:{index:false,follow:false}};
export default function P(){return <CustomerAccount initialMode="forgot" initialTab="details" heading="Set Password" notice="Enter your email and we will send you a secure link to set your password."/>}
