import {onRequestGet as session} from './api/vip/session.js';

const servicePaths=/^\/(?:admin|staff|partner)(?:\/|$)/i;
const entryPages=/^\/(?:account|support)(?:\.html)?\/?$/i;
const storefrontPages=/^\/(?:|(?:index|shop|brand-[a-z0-9-]+)(?:\.html)?\/?)$/i;
const catalogApi=/^\/api\/catalog\/?$/i;
const protectedApis=/^\/api\/(?:catalog|quote|create-checkout|track-order|cancel-order|pin-recovery|vip)(?:\/|$)/i;
const authApis=/^\/api\/vip\/(?:otp|session|credentials)\/?$/i;

export async function onRequest(context){
 const {request,env,next}=context;
 const url=new URL(request.url);
 const path=url.pathname;
 const api=path.startsWith('/api/');
 const page=(request.method==='GET'||request.method==='HEAD')&&
  !servicePaths.test(path)&&!entryPages.test(path)&&!storefrontPages.test(path)&&
  !path.startsWith('/pwa/')&&(/\.html\/?$/i.test(path)||!path.split('/').filter(Boolean).at(-1)?.includes('.'));
 const browsing=!api&&(request.method==='GET'||request.method==='HEAD')&&!servicePaths.test(path)&&(/\.html\/?$/i.test(path)||!path.split('/').filter(Boolean).at(-1)?.includes('.'));
 if(browsing&&env.VIP_PRODUCTION_HOST&&['www.'+env.VIP_PRODUCTION_HOST,'donedeal-51i.pages.dev'].includes(url.hostname)){
  url.hostname=env.VIP_PRODUCTION_HOST;
  return new Response(null,{status:302,headers:{Location:url.href,'Cache-Control':'no-store'}});
 }
 const publicCatalog=catalogApi.test(path)&&(request.method==='GET'||request.method==='HEAD');
 const guardedApi=api&&protectedApis.test(path)&&!authApis.test(path)&&!publicCatalog;
 if((!page||api)&&!guardedApi)return next();

 const result=await session({request,env});
 if(!result.ok)return Response.json({error:'Unable to verify VIP access. Try again.'},{status:503,headers:{'Cache-Control':'no-store'}});
 const member=await result.json();
 if(!member.vip_linked){
  if(api)return Response.json({error:'Link your email to a VIP account to continue.'},{status:401,headers:{'Cache-Control':'no-store'}});
  const target=new URL('/account',url.origin);
  target.searchParams.set('next',path+url.search);
  return new Response(null,{status:302,headers:{Location:target.href,'Cache-Control':'no-store'}});
 }
 const response=await next();
 if(!page||api)return response;
 const headers=new Headers(response.headers);
 headers.set('Cache-Control','private, no-store');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
