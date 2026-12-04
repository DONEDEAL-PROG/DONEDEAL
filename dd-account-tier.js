(()=>{if(location.hostname!=='feature-vip-rewards-review.donedeal-51i.pages.dev')return;
const main=document.querySelector('main'),profile=document.getElementById('compactProfile');if(!main||!profile)return;
const style=document.createElement('style');style.textContent=`
.dd-tier-hero{position:relative;overflow:hidden;border-radius:22px;padding:22px;margin:0 0 16px;border:1px solid #a0a0a055;background:#fff;color:#202128;box-shadow:0 8px 24px #0001}
.dd-tier-hero[data-tier=silver]{background:linear-gradient(125deg,#e7eaf0,#9ca5b2 48%,#d9dfe6);color:#202733}
.dd-tier-hero[data-tier=gold]{background:linear-gradient(125deg,#f7e6ae,#b38a42 60%,#e7cc87);color:#30220d}
.dd-tier-hero[data-tier=platinum]{background:linear-gradient(125deg,#d4e4f1,#607e99 65%,#344a62);color:#101e2b}
.dd-tier-hero[data-tier=elite]{background:linear-gradient(135deg,#392b35,#09090d 55%,#33232d);color:#f5d7e5}
.dd-tier-hero .dd-tier-watermark{position:absolute;right:12px;top:14px;font-size:clamp(36px,10vw,76px);font-weight:900;opacity:.10;pointer-events:none;letter-spacing:-3px}
.dd-tier-hero .dd-compact-profile{position:relative;margin:12px 0 20px!important;background:transparent!important;color:inherit!important;border:0!important;box-shadow:none!important;padding:0!important}
.dd-tier-hero .dd-compact-details strong,.dd-tier-hero .dd-compact-details small{color:inherit!important}
.dd-tier-hero .dd-hero-brand{font-size:12px;letter-spacing:.16em;font-weight:850}
.dd-tier-hero .dd-hero-balance{font-size:36px;font-weight:850;line-height:1.2}
.dd-tier-hero .dd-hero-progress{margin-top:16px;padding:12px;border:1px solid currentColor;border-radius:12px;background:#ffffff15}
.dd-tier-hero progress{width:100%;height:9px;accent-color:#d65b96}
.dd-account-nav{display:flex;gap:6px;overflow:auto;margin:0 0 18px;padding:4px 0}
.dd-account-nav button{flex:1;white-space:nowrap;border:1px solid var(--border,#8885);background:transparent;color:inherit;border-radius:10px;padding:10px 8px;font-weight:650;cursor:pointer}
.dd-account-nav button:focus-visible{outline:2px solid #ed4082}
.dd-account-nav button:hover{background:#8882}
body.dd-tier-layout .dd-legacy-vip-face{display:none!important}
`;document.head.append(style);
const hero=document.createElement('section');hero.className='dd-tier-hero';hero.dataset.tier='basic';hero.innerHTML='<div class="dd-tier-watermark" aria-hidden="true"></div><div class="dd-hero-brand">DONEDEAL · MEMBER</div><div data-profile-slot></div><div data-tier-label style="font-weight:750"></div><div data-points-label style="font-size:13px;margin-top:12px"></div><div class="dd-hero-balance"></div><div class="dd-hero-progress" hidden><div data-progress-label></div><progress max="1" value="0" aria-label="VIP tier progress"></progress></div>';
profile.before(hero);hero.querySelector('[data-profile-slot]').append(profile);
const nav=document.createElement('nav');nav.className='dd-account-nav';nav.setAttribute('aria-label','Account sections');hero.after(nav);
for(const [label,selector] of [['General','.settings'],['Security','.dd-privacy-premium'],['Orders','#historyTitle'],['VIP / Rewards','#ddMembership']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>document.querySelector(selector)?.scrollIntoView({behavior:'smooth',block:'start'});nav.append(b)}
function render(m){const tier=m?.active&&['silver','gold','platinum','elite'].includes(m.tier)?m.tier:'basic';hero.dataset.tier=tier;const label=({basic:'Basic Member',silver:'Silver VIP',gold:'Gold VIP',platinum:'Platinum VIP',elite:'Black Elite'})[tier];hero.querySelector('.dd-tier-watermark').textContent=tier==='basic'?'DD':label.split(' ')[0].toUpperCase();hero.querySelector('[data-tier-label]').textContent=label;hero.querySelector('[data-points-label]').textContent=tier==='basic'?'Membership':'Available rewards points';hero.querySelector('.dd-hero-balance').textContent=tier==='basic'?'Basic':m.spendable_points==null?'Unavailable':Number(m.spendable_points).toLocaleString('en-PH')+' pts';const p=hero.querySelector('.dd-hero-progress');p.hidden=tier==='basic';if(!p.hidden){const bar=p.querySelector('progress');bar.hidden=!m.next_tier;p.querySelector('[data-progress-label]').textContent=m.next_tier?label+' → '+m.next_tier.label+' · '+Number(m.qualifying_points||0).toLocaleString('en-PH')+' / '+Number(m.next_tier.qualifying_points).toLocaleString('en-PH')+' pts':m.earn_bps/100+'% earning rate · '+(tier==='elite'?'Invitation-only membership':'VIP benefits');if(m.next_tier){bar.max=Math.max(1,m.next_tier.qualifying_points);bar.value=Math.max(0,Math.min(bar.max,m.qualifying_points||0))}}}
document.body.classList.add('dd-tier-layout');document.addEventListener('dd-membership-view',e=>render(e.detail));render({active:false});
})();