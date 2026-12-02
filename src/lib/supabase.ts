import {createClient} from '@supabase/supabase-js';
// The publishable key is intentionally browser-visible; access is controlled by RLS.
const url=import.meta.env.VITE_SUPABASE_URL||'https://uqnwusplfgrziuhmvjwi.supabase.co';
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||"sb_publishable_ci2G8oCzQRBnXuy_oRBYNw_Q01SQAsn";
export const db=url&&key?createClient(url,key):null;
