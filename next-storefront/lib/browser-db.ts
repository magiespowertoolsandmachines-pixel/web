import {createClient} from '@supabase/supabase-js';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const db=url==='https://uqnwusplfgrziuhmvjwi.supabase.co'&&key?.startsWith('sb_publishable_')?createClient(url,key):null;
