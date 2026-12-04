const PREVIEW_HOST='feature-vip-rewards-review.donedeal-51i.pages.dev';
export function vipPreview(request,env){return env.VIP_TEST_MODE==='true'&&new URL(request.url).hostname===PREVIEW_HOST;}
export function vipProduction(request,env){const host=new URL(request.url).hostname;return env.VIP_PRODUCTION_ENABLED==='true'&&env.VIP_TEST_MODE!=='true'&&!!env.VIP_PRODUCTION_HOST&&host===env.VIP_PRODUCTION_HOST&&host!==PREVIEW_HOST&&!host.endsWith('.pages.dev');}
export function vipEnabled(request,env){return vipPreview(request,env)||vipProduction(request,env);}
export function vipVouchersEnabled(request,env){return vipProduction(request,env)||(vipPreview(request,env)&&env.VIP_VOUCHER_TEST_MODE==='true');}
