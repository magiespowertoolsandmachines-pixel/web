export function accountRedirect(origin){try{const u=new URL(origin);if((u.protocol==='https:'||(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash)return u.origin+'/account/'}catch{}throw Error('Invalid account origin')}
export function secondsUntil(deadline,now=Date.now()){return Math.max(0,Math.ceil((deadline-now)/1000))}
export function validEmailCode(value){return typeof value==='string'&&/^\d{6,10}$/.test(value.trim())}
export function passwordIssue(password,confirmation){if(password.length<8)return 'Use at least 8 characters.';if(password!==confirmation)return 'Passwords do not match.';return ''}
