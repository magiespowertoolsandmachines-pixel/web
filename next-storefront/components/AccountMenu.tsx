'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {StoreIcon} from './StoreIcon';
import {projectUrl,projectPublishableKey} from '../lib/browser-config.mjs';
// Sellzy-style account widget. Signed out: Login / Register / Forgot / Set Password.
// Signed in: person icon + first name, menu with My Account / Profile / Logout.
// Reads the saved Supabase session from this browser (no extra library on page load).
const KEY='sb-uqnwusplfgrziuhmvjwi-auth-token';
type Who={first:string;email:string;id:string;token:string}|null;
function cap(s:string){return s?s[0].toUpperCase()+s.slice(1).toLowerCase():s}
function readWho():Who{try{const raw=localStorage.getItem(KEY);if(!raw)return null;const s=JSON.parse(raw);const sess=s?.currentSession??s;const user=sess?.user;if(!user||!(sess.refresh_token||(sess.expires_at&&sess.expires_at*1000>Date.now())))return null;const m=user.user_metadata??{};const full=String(m.first_name||m.given_name||m.full_name||m.name||'').trim();const email=String(user.email||'');const first=full?full.split(/\s+/)[0]:cap((email.split('@')[0]||'').split(/[._\-+0-9]/).filter(Boolean)[0]||'Account');return {first:first.slice(0,18),email,id:String(user.id||''),token:String(sess.access_token||'')}}catch{return null}}
const guest:[string,string,string][]=[['lock','Login','/account/login/'],['id','Register','/account/register/'],['access','Forgot Password','/account/forgot-password/'],['password','Set Password','/account/set-password/']];
export function AccountMenu(){const [who,setWho]=useState<Who>(null),[ready,setReady]=useState(false),[busy,setBusy]=useState(false);const [staff,setStaff]=useState(false);
  // Staff check: RLS lets a signed-in user read only their own staff_members row.
  useEffect(()=>{setStaff(false);if(!who?.id||!who.token)return;let on=true;const cached=sessionStorage.getItem('magies-staff-'+who.id);if(cached!==null){setStaff(cached==='1');return}
    fetch(projectUrl+'/rest/v1/staff_members?select=role&user_id=eq.'+encodeURIComponent(who.id)+'&limit=1',{headers:{apikey:projectPublishableKey,Authorization:'Bearer '+who.token}}).then(r=>r.ok?r.json():[]).then((rows:unknown)=>{const yes=Array.isArray(rows)&&rows.length>0;if(on){setStaff(yes);try{sessionStorage.setItem('magies-staff-'+who.id,yes?'1':'0')}catch{}}}).catch(()=>{});return()=>{on=false}},[who?.id,who?.token]);
  useEffect(()=>{const sync=()=>setWho(readWho());sync();setReady(true);const on=(e:StorageEvent)=>{if(!e.key||e.key===KEY)sync()};window.addEventListener('storage',on);window.addEventListener('focus',sync);const t=setInterval(sync,4000);return()=>{window.removeEventListener('storage',on);window.removeEventListener('focus',sync);clearInterval(t)}},[]);
  async function logout(){if(busy)return;setBusy(true);try{const {db}=await import('../lib/browser-db');await db?.auth.signOut()}catch{}try{localStorage.removeItem(KEY);Object.keys(sessionStorage).filter(k=>k.startsWith('magies-staff-')).forEach(k=>sessionStorage.removeItem(k))}catch{}setWho(null);setBusy(false);window.location.assign('/')}
  if(ready&&who)return <div className="hdr-account is-in"><Link href="/account/" className="hdr-widget" aria-haspopup="true"><span className="hdr-circle"><StoreIcon name="user" size={24}/></span><span className="hdr-text"><small>Hello,</small><strong>{who.first}</strong></span><StoreIcon name="arrow-down" size={22} className="hdr-caret"/></Link>
    <ul className="hdr-menu" aria-label="Account menu"><li className="hdr-menu-who"><strong>{who.first}</strong><small>{who.email}</small></li><li><Link href="/account/"><span><StoreIcon name="grid" size={17}/></span>My Account</Link></li>{staff&&<li><a href="/admin/"><span><StoreIcon name="shield" size={17}/></span>Admin</a></li>}<li><Link href="/account/profile/"><span><StoreIcon name="user" size={17}/></span>Profile</Link></li><li><button type="button" onClick={()=>void logout()} disabled={busy}><span><StoreIcon name="logout" size={17}/></span>{busy?'Logging out…':'Logout'}</button></li></ul></div>;
  return <div className="hdr-account"><Link href="/account/login/" className="hdr-widget" aria-haspopup="true"><span className="hdr-circle"><StoreIcon name="lock" size={24}/></span><span className="hdr-text"><small>Account</small><strong>log in</strong></span><StoreIcon name="arrow-down" size={22} className="hdr-caret"/></Link>
    <ul className="hdr-menu" aria-label="Account pages">{guest.map(([icon,label,href])=><li key={href}><Link href={href}><span><StoreIcon name={icon} size={17}/></span>{label}</Link></li>)}</ul></div>}
