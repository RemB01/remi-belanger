import nextEnv from '@next/env';

nextEnv.loadEnvConfig(process.cwd());
const {CRON_SECRET,NEXTAUTH_URL}=process.env;
if(!CRON_SECRET||!NEXTAUTH_URL)throw new Error('Configurez CRON_SECRET et NEXTAUTH_URL.');
const target=new URL('/api/cron/growth',NEXTAUTH_URL);
if(target.protocol!=='https:'&&!['localhost','127.0.0.1','[::1]'].includes(target.hostname)){
 throw new Error('HTTPS est requis pour une instance distante.');
}
const result=await fetch(target,{method:'POST',headers:{Authorization:'Bearer '+CRON_SECRET},redirect:'error',signal:AbortSignal.timeout(65000)});
if(!result.ok)throw new Error('Suivi planifié interrompu : HTTP '+result.status);
console.log(await result.json());
