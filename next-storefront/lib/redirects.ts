import {notFound,permanentRedirect} from 'next/navigation';import {findRedirect} from './store.mjs';
// A missing page first checks the redirect table (old or renamed URLs), then answers 404.
export async function redirectOr404(path:string):Promise<never>{const to=await findRedirect(path);if(to)permanentRedirect(to);notFound()}
