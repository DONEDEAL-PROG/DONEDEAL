const PREVIEW_HOST='feature-vip-rewards-review.donedeal-51i.pages.dev';
export function vipPreview(request,env){return env.VIP_TEST_MODE==='true'&&[PREVIEW_HOST,'feature-luxury-membership-ca.donedeal-51i.pages.dev','fix-checkout-no-pin-order-hi.donedeal-51i.pages.dev','fix-support-ticket-history-p.donedeal-51i.pages.dev','fix-tier-settings.donedeal-51i.pages.dev','fix-wishlist-heart.donedeal-51i.pages.dev'].includes(new URL(request.url).hostname);}
export function vipProduction(request,env){const host=new URL(request.url).hostname;return env.VIP_PRODUCTION_ENABLED==='true'&&env.VIP_TEST_MODE!=='true'&&!!env.VIP_PRODUCTION_HOST&&host===env.VIP_PRODUCTION_HOST&&host!==PREVIEW_HOST&&!host.endsWith('.pages.dev');}
export function vipEnabled(request,env){return vipPreview(request,env)||vipProduction(request,env);}
export function vipVouchersEnabled(request,env){return vipProduction(request,env)||(vipPreview(request,env)&&env.VIP_VOUCHER_TEST_MODE==='true');}
