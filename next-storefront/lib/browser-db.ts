import {createClient} from '@supabase/supabase-js';
import {browserConfig} from './browser-config.mjs';
const config=browserConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export const db=config?createClient(config.url,config.key):null;
