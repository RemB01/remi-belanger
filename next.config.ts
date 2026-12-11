import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
 poweredByHeader: false,
 // This project uses the TypeScript 5 compiler API for Next.js type checking.
 experimental: {useTypeScriptCli:false},
 async headers(){return [{source:'/:path*',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'X-Frame-Options',value:'DENY'}]}];},
};
export default nextConfig;
