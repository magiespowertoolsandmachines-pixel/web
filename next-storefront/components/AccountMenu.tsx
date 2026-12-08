import Link from 'next/link';import {StoreIcon} from './StoreIcon';
// Sellzy-style account widget: hover/focus opens the account pages menu.
const items:[string,string,string][]=[['lock','Login','/account/login/'],['id','Register','/account/register/'],['access','Forgot Password','/account/forgot-password/'],['password','Set Password','/account/set-password/'],['user','My Account','/account/']];
export function AccountMenu(){return <div className="hdr-account"><Link href="/account/login/" className="hdr-widget" aria-haspopup="true"><span className="hdr-circle"><StoreIcon name="lock" size={24}/></span><span className="hdr-text"><small>Account</small><strong>log in</strong></span><StoreIcon name="arrow-down" size={22} className="hdr-caret"/></Link>
  <ul className="hdr-menu" aria-label="Account pages">{items.map(([icon,label,href])=><li key={href}><Link href={href}><span><StoreIcon name={icon} size={17}/></span>{label}</Link></li>)}</ul></div>}
