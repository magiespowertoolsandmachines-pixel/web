// The publishable key is intentionally public, not a service-role credential.
// This fallback matches the existing staff application and is limited to the project's exact origin.
export const projectUrl='https://uqnwusplfgrziuhmvjwi.supabase.co';
export const projectPublishableKey='sb_publishable_ci2G8oCzQRBnXuy_oRBYNw_Q01SQAsn';
export function browserConfig(rawUrl,rawKey){const url=rawUrl||projectUrl,key=rawKey||projectPublishableKey;if(url!==projectUrl||typeof key!=='string'||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return null;return {url,key}}
