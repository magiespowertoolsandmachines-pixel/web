import type {NextConfig} from 'next';
const config:NextConfig={poweredByHeader:false,compress:true,trailingSlash:true,images:{remotePatterns:[{protocol:'https',hostname:'uqnwusplfgrziuhmvjwi.supabase.co',pathname:'/storage/v1/object/public/product-images/**',search:''}],formats:['image/avif','image/webp'],dangerouslyAllowSVG:false,maximumRedirects:0},async headers(){return [{source:'/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'X-Content-Type-Options',value:'nosniff'}]}]}};
export default config;
