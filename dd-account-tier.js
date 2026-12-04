(()=>{if(!['fix-profile-account-first.donedeal-51i.pages.dev','feature-vip-rewards-review.donedeal-51i.pages.dev','donedealgadgets.com','www.donedealgadgets.com'].includes(location.hostname))return;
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

.dd-tier-hero{padding:20px 18px 18px;border-radius:24px;isolation:isolate;background:linear-gradient(155deg,#fff 0%,#fff 35%,#f4f1f3 67%,#fff 100%);box-shadow:inset 0 1px 2px #fff,0 12px 30px #0003}
.dd-tier-hero:before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(125deg,transparent 18%,#ffffff65 37%,#ffffff12 49%,transparent 58%);border-radius:inherit}
.dd-tier-hero[data-tier=silver]{background:linear-gradient(145deg,#f6f8fc,#a0a8b5 28%,#e8edf5 46%,#7b8594 76%,#d8dee7);color:#17202c}
.dd-tier-hero[data-tier=gold]{background:linear-gradient(145deg,#fff1bf,#b48a42 30%,#f9e4a7 49%,#94702d 78%,#e7ca80);color:#30220d}
.dd-tier-hero[data-tier=platinum]{background:linear-gradient(145deg,#d9e9f6,#526d89 32%,#adc7dc 48%,#334b64 80%,#6d8da7);color:#101b28}
.dd-tier-hero[data-tier=elite]{background:linear-gradient(145deg,#59404e,#151219 32%,#30232d 48%,#09090e 78%,#503544);color:#fce4ee;border-color:#b7849b}
.dd-tier-hero #compactProfile{background:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important;color:inherit!important;padding:0!important;margin:16px 0!important;border-radius:0!important}
.dd-tier-hero #compactProfile:before,.dd-tier-hero #compactProfile:after{display:none!important}
.dd-tier-hero #compactProfile .dd-compact-avatar{background:linear-gradient(145deg,#f5d9e4,#a56b85);color:#35202c;border:1px solid #ffffff99;box-shadow:inset 0 1px 2px #fff8;width:46px;height:46px}
.dd-tier-hero #unlockPrivate{background:#ffffff26!important;color:inherit!important;border:1px solid currentColor!important;box-shadow:none!important}
.dd-tier-hero .dd-tier-watermark{font-size:70px;top:auto;bottom:0;right:14px;opacity:.08}
.dd-tier-hero [data-tier-label]{font-size:12px;letter-spacing:.1em;text-transform:uppercase}
.dd-tier-hero .dd-hero-balance{font-size:29px}
.dd-tier-hero[data-tier=basic] [data-points-label],.dd-tier-hero[data-tier=basic] .dd-hero-balance{display:none}
.dd-tier-hero .dd-hero-progress{border-color:#ffffff60;background:#ffffff24}
.dd-account-nav{gap:0;border-bottom:1px solid #8884}
.dd-account-nav button{border:0;border-radius:0;font-size:12px;padding:12px 5px}
.dd-account-nav button:focus,.dd-account-nav button:hover{box-shadow:inset 0 -2px #ed4082;background:transparent}

body .dd-tier-hero{--card-ink:#25252c;--card-muted:#50515a;--halo:#e8e5ef; background:radial-gradient(ellipse at 18% 0%,#fff 0%,transparent 65%),linear-gradient(145deg,#fff,#f1eff3 75%,#faf9fc);border-color:#fff9;box-shadow:0 0 20px color-mix(in srgb,var(--halo) 15%,transparent),0 8px 24px #0002,inset 0 1px 2px #fff9}
body .dd-tier-hero[data-tier=silver]{--card-ink:#18212e;--card-muted:#354252;--halo:#c4d1e4;background:radial-gradient(ellipse at 15% 0%,#f5f8ff,transparent 70%),linear-gradient(145deg,#c7d0dd,#9ba8ba 75%,#d0d9e5)}
body .dd-tier-hero[data-tier=gold]{--card-ink:#35240c;--card-muted:#594019;--halo:#e8c77e;background:radial-gradient(ellipse at 15% 0%,#fff0c8,transparent 70%),linear-gradient(145deg,#e7cf99,#bc9856 75%,#e5ca90)}
body .dd-tier-hero[data-tier=platinum]{--card-ink:#f5f9ff;--card-muted:#e0e8f3;--halo:#a6c7ed;background:radial-gradient(ellipse at 15% 0%,#536d8a,transparent 70%),linear-gradient(145deg,#405975,#26394e 75%,#465f7b)}
body .dd-tier-hero[data-tier=elite]{--card-ink:#fff1f7;--card-muted:#e6c3d3;--halo:#d19ab5;background:radial-gradient(ellipse at 15% 0%,#513b49,transparent 70%),linear-gradient(145deg,#30242f,#101016 75%,#392733);border-color:#b7849b77}
body .dd-tier-hero:before{z-index:0;background:linear-gradient(125deg,transparent 15%,#ffffff20 37%,#ffffff09 48%,transparent 65%);pointer-events:none}
body .dd-tier-hero>*{position:relative}
body .dd-tier-hero .dd-tier-watermark{position:absolute;color:var(--card-ink)!important}
body .dd-tier-hero,body .dd-tier-hero #compactProfile,body .dd-tier-hero #compactProfile #compactName,body .dd-tier-hero #compactProfile #unlockPrivate,body .dd-tier-hero .dd-hero-brand,body .dd-tier-hero [data-tier-label],body .dd-tier-hero .dd-hero-balance{color:var(--card-ink)!important}
body .dd-tier-hero #compactProfile #compactEmail,body .dd-tier-hero #compactProfile #compactNote,body .dd-tier-hero [data-points-label],body .dd-tier-hero [data-progress-label]{color:var(--card-muted)!important}
body .dd-tier-hero #compactProfile #compactName{opacity:1!important;-webkit-text-fill-color:var(--card-ink)!important}
body .dd-tier-hero #compactProfile #compactEmail,body .dd-tier-hero #compactProfile #compactNote{-webkit-text-fill-color:var(--card-muted)!important}

body.dd-tier-layout main{font-weight:550;line-height:1.55}
body.dd-tier-layout main h1{font-weight:850;letter-spacing:-.045em}
body.dd-tier-layout main h2{font-size:20px;font-weight:800;letter-spacing:-.025em}
body.dd-tier-layout main h3{font-size:17px;font-weight:800}
body.dd-tier-layout main h4{font-size:15px;font-weight:750}
body.dd-tier-layout main small,body.dd-tier-layout main .muted{font-size:13px;font-weight:600;line-height:1.5}
body.dd-tier-layout main label{font-size:13px;font-weight:750}
body.dd-tier-layout main button:not(.link):not(.dd-account-nav button){min-height:44px;border-radius:12px!important;padding:11px 17px!important;font-size:14px!important;font-weight:750!important;letter-spacing:.005em;line-height:1.3;cursor:pointer}
body.dd-tier-layout main #ddMembership button:not(:disabled),body.dd-tier-layout main #ddPremiumUnlock,body.dd-tier-layout main .primary{background:linear-gradient(165deg,#c52e69,#a51d50)!important;color:#fff!important;border:1px solid #b32b60!important;box-shadow:inset 0 1px 0 #ffffff35,0 3px 8px #0002!important}
body.dd-tier-layout main button:disabled{opacity:.65;cursor:not-allowed;box-shadow:none!important}
body.dd-tier-layout main button:focus-visible{outline:3px solid #e85b97;outline-offset:3px}
body.dd-tier-layout main #ddMembership input{min-height:48px;border-radius:12px;font-weight:600;font-size:16px}
body.dd-tier-layout main #ddMembership form{display:grid;gap:10px}
body.dd-tier-layout main #ddMembership article{border-radius:18px!important;padding:18px!important}
body.dd-tier-layout main .panel,body.dd-tier-layout main .dd-privacy-premium{border-radius:20px}
body.dd-tier-layout .dd-tier-hero{padding:24px 20px; border-radius:24px}
body.dd-tier-layout .dd-tier-hero #compactName{font-size:19px!important;font-weight:800!important;letter-spacing:-.025em}
body.dd-tier-layout .dd-tier-hero #compactEmail,body.dd-tier-layout .dd-tier-hero #compactNote{font-size:13px!important;font-weight:650!important}
body.dd-tier-layout .dd-tier-hero #compactInitials{font-size:20px;font-weight:800;width:52px;height:52px}
body.dd-tier-layout .dd-tier-hero #unlockPrivate{background:var(--card-ink)!important;color:var(--halo)!important;border:1px solid transparent!important;box-shadow:0 2px 5px #0002!important}
body.dd-tier-layout .dd-tier-hero [data-tier-label]{font-size:15px;font-weight:850!important;letter-spacing:.075em}
body.dd-tier-layout .dd-tier-hero .dd-hero-balance{font-size:36px;font-weight:850;letter-spacing:-.035em}
body.dd-tier-layout .dd-tier-hero [data-points-label],body.dd-tier-layout .dd-tier-hero [data-progress-label]{font-size:13px;font-weight:700}
body.dd-tier-layout .dd-account-nav{gap:5px;padding:6px;border:1px solid var(--border,#8885);border-radius:16px;margin-bottom:20px}
body.dd-tier-layout .dd-account-nav button{min-height:44px;border-radius:10px;font-size:13px;font-weight:750;padding:10px 8px;box-shadow:none}
body.dd-tier-layout .dd-account-nav button:hover,body.dd-tier-layout .dd-account-nav button[aria-current=true]{background:#a51d50;color:#fff;box-shadow:none}
@media(max-width:400px){body.dd-tier-layout .dd-tier-hero{padding:20px 14px}body.dd-tier-layout .dd-account-nav button{font-size:12px;padding:9px 5px}}

body.dd-tier-layout{--action-top:#41434b;--action-bottom:#292b33;--action-ink:#fff;--action-edge:#535660}
body.dd-tier-layout[data-membership-tier=silver]{--action-top:#526174;--action-bottom:#303c4c;--action-ink:#fff;--action-edge:#64758a}
body.dd-tier-layout[data-membership-tier=gold]{--action-top:#806025;--action-bottom:#594013;--action-ink:#fff8e6;--action-edge:#987538}
body.dd-tier-layout[data-membership-tier=platinum]{--action-top:#476781;--action-bottom:#263e58;--action-ink:#f5faff;--action-edge:#6485a1}
body.dd-tier-layout[data-membership-tier=elite]{--action-top:#392c38;--action-bottom:#141118;--action-ink:#f9dce9;--action-edge:#967087}
body.dd-tier-layout main #ddMembership button:not(:disabled),body.dd-tier-layout main #ddPremiumUnlock,body.dd-tier-layout main .primary,body.dd-tier-layout main .dd-tier-hero #unlockPrivate{background:linear-gradient(165deg,var(--action-top),var(--action-bottom))!important;color:var(--action-ink)!important;border:1px solid var(--action-edge)!important;box-shadow:inset 0 1px 0 #ffffff30,0 3px 8px #0002!important}
body.dd-tier-layout .dd-account-nav button:hover,body.dd-tier-layout .dd-account-nav button[aria-current=true]{background:linear-gradient(165deg,var(--action-top),var(--action-bottom));color:var(--action-ink)}
body.dd-tier-layout main button:focus-visible{outline-color:var(--action-edge)}

body.dd-tier-layout .dd-tier-hero[data-tier=elite]{--card-ink:#fff4fa;--card-muted:#e8cbdc;background:radial-gradient(ellipse at 95% 0%,#452b3b 0%,transparent 45%),linear-gradient(145deg,#18151b 0%,#08080b 42%,#101014 78%,#241822 100%);border:1px solid #bc8ba5;box-shadow:0 0 5px #e4a9cb66,0 0 22px #cf82ae45,0 0 48px #a95d9230,0 12px 28px #0005,inset 0 1px 1px #f6cce77a}
body.dd-tier-layout .dd-tier-hero[data-tier=elite]:before{background:linear-gradient(125deg,transparent 24%,#d9b4ca12 38%,#fff1fa18 43%,transparent 55%);}
body.dd-tier-layout .dd-tier-hero[data-tier=elite] [data-tier-label]{color:#f3cde2!important;text-shadow:0 0 12px #d995bd55}
body.dd-tier-layout .dd-tier-hero[data-tier=elite] .dd-hero-balance{color:#fff!important;text-shadow:0 0 16px #e8b1d34a}
body.dd-tier-layout[data-membership-tier=elite]{--action-top:#1c1920;--action-bottom:#08080b;--action-ink:#ffe6f3;--action-edge:#a87995}
body.dd-tier-layout[data-membership-tier=elite] main #ddMembership button:not(:disabled),body.dd-tier-layout[data-membership-tier=elite] main #ddPremiumUnlock,body.dd-tier-layout[data-membership-tier=elite] main .primary,body.dd-tier-layout[data-membership-tier=elite] main .dd-tier-hero #unlockPrivate{box-shadow:inset 0 1px 0 #e7b5d04a,0 0 12px #c47da744,0 3px 8px #0004!important}
body.dd-tier-layout[data-membership-tier=elite] .dd-account-nav button[aria-current=true]{border:1px solid #a87995;box-shadow:0 0 10px #c47da744}

body.dd-tier-layout .dd-tier-hero[data-tier=elite]{--card-ink:#fafafa;--card-muted:#d4d4db;--halo:#d5d5df;background:radial-gradient(ellipse at 95% 0%,#34343d 0%,transparent 45%),linear-gradient(145deg,#19191e,#08080b 42%,#101014 78%,#24242b);border-color:#a9a9b5;box-shadow:0 0 5px #e2e2ed66,0 0 22px #c4c4d445,0 0 48px #b5b5c530,0 12px 28px #0005,inset 0 1px 1px #eeeeff7a}
body.dd-tier-layout .dd-tier-hero[data-tier=elite]:before{background:linear-gradient(125deg,transparent 24%,#d9d9e512 38%,#ffffff18 43%,transparent 55%)}
body.dd-tier-layout .dd-tier-hero[data-tier=elite] [data-tier-label]{color:#f1f1f5!important;text-shadow:0 0 12px #e1e1ed55}
body.dd-tier-layout .dd-tier-hero[data-tier=elite] .dd-hero-balance{text-shadow:0 0 16px #e8e8f34a}
body.dd-tier-layout .dd-tier-hero[data-tier=elite] #compactInitials{background:linear-gradient(145deg,#d9d9e0,#777780);color:#15151b}
body.dd-tier-layout[data-membership-tier=elite]{--action-top:#1e1e24;--action-bottom:#08080b;--action-ink:#f5f5fa;--action-edge:#9696a4}
body.dd-tier-layout[data-membership-tier=elite] main #ddMembership button:not(:disabled),body.dd-tier-layout[data-membership-tier=elite] main #ddPremiumUnlock,body.dd-tier-layout[data-membership-tier=elite] main .primary,body.dd-tier-layout[data-membership-tier=elite] main .dd-tier-hero #unlockPrivate{box-shadow:inset 0 1px 0 #e7e7f04a,0 0 12px #c4c4d444,0 3px 8px #0004!important}
body.dd-tier-layout[data-membership-tier=elite] .dd-account-nav button[aria-current=true]{border-color:#9696a4;box-shadow:0 0 10px #c4c4d444}

body.dd-tier-layout .dd-voucher-balance{background:linear-gradient(145deg,var(--action-top),var(--action-bottom));color:var(--action-ink)!important;border:1px solid var(--action-edge);border-radius:16px;padding:18px;font-size:23px;font-weight:850;margin:0;box-shadow:0 5px 14px #0002}
body.dd-tier-layout .dd-voucher-list{display:grid;gap:12px}
body.dd-tier-layout .dd-voucher-ticket,body.dd-tier-layout .dd-pickup-card,body.dd-tier-layout .dd-push-setting{border:1px solid var(--border,#8885)!important;border-radius:16px!important;padding:16px!important;box-shadow:0 4px 12px #00000012!important;background:var(--pv-card,transparent)}
body.dd-tier-layout .dd-voucher-ticket[data-status=available]{border-left:4px solid var(--action-edge)!important}
body.dd-tier-layout .dd-ticket-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
body.dd-tier-layout .dd-ticket-top strong{font-size:19px;font-weight:850}
body.dd-tier-layout .dd-ticket-status{font-size:11px!important;font-weight:800!important;text-transform:capitalize;background:var(--action-top);color:var(--action-ink)!important;padding:5px 10px;border-radius:20px;margin:0!important}
body.dd-tier-layout .dd-voucher-ticket:not([data-status=available]) .dd-ticket-status{background:#e1e1e5;color:#383841!important}
body.dd-tier-layout .dd-voucher-ticket code{font-size:12px;line-height:1.5;overflow-wrap:anywhere;padding:9px;border:1px dashed var(--border,#8885);border-radius:8px}
body.dd-tier-layout .dd-pickup-card[data-unread=true]{border-color:var(--action-edge)!important;box-shadow:0 0 18px color-mix(in srgb,var(--action-edge) 35%,transparent)!important}
body.dd-tier-layout .dd-pickup-code{background:linear-gradient(145deg,var(--action-top),var(--action-bottom));color:var(--action-ink)!important;border-radius:12px;padding:14px;font-size:16px;overflow-wrap:anywhere}
body.dd-tier-layout .dd-pickup-actions{display:flex;gap:8px;flex-wrap:wrap}
body.dd-tier-layout .dd-pickup-actions button{flex:1;min-height:44px;padding:10px 12px;border-radius:10px;border:1px solid var(--action-edge);font-weight:750;font-size:13px;text-decoration:none;background:linear-gradient(145deg,var(--action-top),var(--action-bottom));color:var(--action-ink)!important}
body.dd-tier-layout .dd-pickup-actions button:first-child:not(:last-child){background:transparent;color:inherit!important}
body.dd-tier-layout .dd-points-activity{border-top:1px solid var(--border,#8885);padding-top:12px}
body.dd-tier-layout .dd-points-activity summary{font-weight:800;cursor:pointer;padding:8px 0}
body.dd-tier-layout .dd-push-setting button{width:100%}
body.dd-tier-layout .dd-vip-dashboard>strong{color:inherit!important}
body.dd-tier-layout .dd-vip-vouchers form p:empty{display:none}

body.dd-tier-layout .dd-account-nav button{display:grid;justify-items:center;gap:5px;min-height:66px;flex:1}
body.dd-tier-layout .dd-account-nav button svg{width:23px;height:23px}
body.dd-tier-layout[data-account-tab=Account] [data-account-section]:not([data-account-section=Account]),body.dd-tier-layout[data-account-tab=Vouchers] [data-account-section]:not([data-account-section=Vouchers]),body.dd-tier-layout[data-account-tab=Orders] [data-account-section]:not([data-account-section=Orders]),body.dd-tier-layout[data-account-tab=Points] [data-account-section]:not([data-account-section=Points]),body.dd-tier-layout[data-account-tab=Settings] [data-account-section]:not([data-account-section=Settings]){display:none!important}
body.dd-tier-layout #ddMembership:has(.dd-vip-dashboard){border:0!important;background:transparent!important;box-shadow:none!important;padding:0!important}
body.dd-tier-layout[data-account-tab=Orders] #ddMembership{display:none!important}
body.dd-tier-layout .dd-tier-hero .dd-tier-info{position:absolute;right:20px;bottom:18px;min-width:44px;background:transparent!important;color:var(--card-ink)!important;border:0!important;box-shadow:none!important;font-size:24px!important}
body.dd-tier-layout .dd-tier-details{max-width:min(88vw,420px);border:1px solid var(--action-edge);border-radius:20px;padding:24px;background:var(--action-bottom);color:var(--action-ink);line-height:1.7}
body.dd-tier-layout .dd-tier-details::backdrop{background:#0009}
body.dd-tier-layout .dd-tier-details button{background:var(--action-top);color:var(--action-ink);border:1px solid var(--action-edge);width:100%}

.dd-order-timeline{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));list-style:none;padding:0;margin:20px 0;gap:0}
.dd-order-timeline li{position:relative;text-align:center;font-size:11px;font-weight:650;padding-top:30px;color:inherit}
.dd-order-timeline li:before{content:'';position:absolute;top:6px;left:calc(50% - 8px);width:16px;height:16px;border-radius:50%;background:#8885;border:2px solid var(--action-edge);z-index:1}
.dd-order-timeline li:not(:first-child):after{content:'';position:absolute;top:14px;right:50%;width:100%;height:2px;background:#8885}
.dd-order-timeline li[data-complete=true]:before,.dd-order-timeline li[data-complete=true]:after{background:var(--action-edge)}
.dd-order-timeline li[aria-current=step]:before{box-shadow:0 0 0 4px color-mix(in srgb,var(--action-edge) 30%,transparent)}
body.dd-tier-layout .dd-balance-eye{background:transparent!important;color:var(--card-ink)!important;border:1px solid currentColor;font-size:12px!important;min-height:44px}
body.dd-hide-points .dd-hero-balance,body.dd-hide-points .dd-vip-dashboard>strong,body.dd-hide-points .dd-voucher-balance{font-size:0!important;user-select:none}
body.dd-hide-points .dd-hero-balance:after,body.dd-hide-points .dd-vip-dashboard>strong:after,body.dd-hide-points .dd-voucher-balance:after{content:'••••';font-size:30px;letter-spacing:5px}
.dd-loading-skeleton{min-height:100px;border-radius:16px;padding:20px;background:linear-gradient(100deg,#8881 25%,#8883 50%,#8881 75%);background-size:200% 100%;animation:ddSkeleton 1.5s ease-in-out infinite;font-weight:650}@keyframes ddSkeleton{to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.dd-loading-skeleton{animation:none}}
body.dd-tier-layout .dd-tier-hero:not([data-tier=basic]){--card-ink:#fff;--card-muted:#e3e5ed;--metal:#d5dce9;--base:#242a36;--deep:#11151d;--shine:#ffffff;--halo:#c8d4e8;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px 14px;padding:22px 18px 30px;background:radial-gradient(ellipse at 90% 0%,var(--base),transparent 60%),linear-gradient(145deg,var(--base),var(--deep) 52%,var(--base));border:1px solid var(--metal);box-shadow:0 0 5px var(--metal),0 0 24px color-mix(in srgb,var(--halo) 45%,transparent),inset 0 1px 2px #fff9}
body.dd-tier-layout .dd-tier-hero[data-tier=gold]{--metal:#e8c77d;--base:#594019;--deep:#1e170b;--halo:#e8b84d;--card-muted:#f4e6c9}
body.dd-tier-layout .dd-tier-hero[data-tier=platinum]{--metal:#c5c4f4;--base:#353550;--deep:#151522;--halo:#b6b4ee}
body.dd-tier-layout .dd-tier-hero[data-tier=elite]{--metal:#d4d4df;--base:#222228;--deep:#08080b;--halo:#d5d5df}
body.dd-tier-layout .dd-tier-hero:not([data-tier=basic]):before{inset:-40% -20% 22% -35%;border-radius:50%;transform:rotate(-24deg);background:linear-gradient(155deg,transparent 40%,color-mix(in srgb,var(--metal) 20%,transparent) 76%,transparent 90%);border-bottom:1px solid #ffffff45}
body.dd-tier-layout .dd-tier-hero:not([data-tier=basic]):after{content:'';position:absolute;pointer-events:none;inset:58% -15% -18% -20%;border-radius:50%;transform:rotate(-12deg);border-top:2px solid var(--metal);box-shadow:0 -5px 20px color-mix(in srgb,var(--halo) 55%,transparent);background:linear-gradient(180deg,#ffffff0c,transparent);z-index:0}
body.dd-tier-layout .dd-tier-hero:not([data-tier=basic])>*{z-index:1}
body.dd-tier-layout .dd-tier-hero .dd-hero-brand{grid-column:1/-1;display:flex;align-items:center;gap:8px;padding-right:38px;letter-spacing:0;font-size:20px;font-weight:850}
.dd-hero-brand img{width:38px;height:38px;object-fit:contain}.dd-hero-brand .dd-brand-accent{color:#f13c83}.dd-hero-brand small{display:block;font-size:9px!important;letter-spacing:.25em;color:var(--card-muted);margin-top:3px}
body.dd-tier-layout .dd-tier-hero:not([data-tier=basic]) [data-profile-slot]{grid-column:1/-1}
body.dd-tier-layout .dd-tier-hero:not([data-tier=basic]) #compactProfile{margin:4px 0!important}
body.dd-tier-layout .dd-tier-hero:not([data-tier=basic]) [data-tier-label]{grid-column:1/-1;justify-self:start;border:1px solid var(--metal);border-radius:9px;padding:6px 12px;background:linear-gradient(145deg,#ffffff20,#0005);box-shadow:inset 0 1px 1px #fff5,0 0 9px color-mix(in srgb,var(--halo) 30%,transparent)}
body.dd-tier-layout .dd-tier-hero:not([data-tier=basic]) [data-points-label]{grid-column:1/-1;margin-top:0!important}
body.dd-tier-layout .dd-tier-hero:not([data-tier=basic]) .dd-hero-balance{grid-column:1;align-self:center;overflow-wrap:anywhere}
body.dd-tier-layout .dd-tier-hero:not([data-tier=basic]) .dd-balance-eye{grid-column:2;justify-self:start;border:0!important;box-shadow:none!important}
body.dd-tier-layout .dd-tier-hero .dd-tier-info{top:12px;bottom:auto;right:10px}
body.dd-tier-layout .dd-tier-hero .dd-tier-watermark{font-size:0;right:-22px;bottom:-8px;width:140px;height:140px;background:url('/done-deal-mark.png') center/contain no-repeat;filter:grayscale(1);opacity:.12;z-index:0}
body.dd-tier-layout .dd-tier-hero:not([data-tier=basic]) #compactInitials{background:linear-gradient(145deg,#f0f0f5,#888d99);color:#15151b}
body.dd-tier-layout .dd-tier-hero [hidden]{display:none!important}

body.dd-tier-layout .dd-tier-hero:not([data-tier=basic]) .dd-hero-balance{font-size:26px;line-height:1.25}
body.dd-tier-layout .dd-tier-hero .dd-hero-brand img{mix-blend-mode:screen;border:0;background:transparent;box-shadow:none}
body.dd-tier-layout .dd-tier-hero .dd-tier-watermark{mix-blend-mode:screen}
body.dd-tier-layout .dd-tier-hero[data-tier=elite]{background:radial-gradient(ellipse at 95% 0%,#34343d,transparent 48%),linear-gradient(145deg,#17171c,#070709 55%,#17171d);box-shadow:0 0 5px #fff,0 0 22px #d5d5df80,0 0 40px #d5d5df25,inset 0 1px 2px #fff}
body.dd-tier-layout .dd-tier-hero[data-tier=elite]:after{inset:72% -12% -24% -15%;transform:rotate(-9deg);border-top:2px solid #ff438f;box-shadow:0 -2px 5px #ff78b5,0 -5px 17px #ff167b99,0 -10px 30px #ff167b33;background:linear-gradient(180deg,#ff167b12,transparent)}
body.dd-tier-layout .dd-tier-hero[data-tier=elite]:before{background:linear-gradient(155deg,transparent 40%,#ffffff15 76%,transparent 90%);border-bottom:1px solid #ffffff80;box-shadow:0 2px 12px #ffffff30}
body.dd-tier-layout .dd-tier-hero[data-tier=elite] [data-tier-label]{display:flex;align-items:center;gap:8px;box-shadow:inset 0 1px 1px #fff8,0 0 9px #ffffff55}
.dd-tier-crown{width:20px;height:20px;flex:none}
.dd-wallet-filters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.dd-wallet-filters button{min-height:44px;text-transform:capitalize}.dd-wallet-filters button[aria-pressed=true]{outline:2px solid var(--action-edge)}.dd-voucher-ticket[hidden],.dd-order-count[hidden]{display:none!important}.dd-account-nav button{position:relative}.dd-order-count{position:absolute;top:5px;right:5px;background:#c72466;color:white;border-radius:20px;padding:2px 6px;font-size:11px}@media(min-width:900px){body.dd-tier-layout main{display:grid!important;grid-template-columns:minmax(280px,340px) minmax(0,1fr)!important;grid-template-rows:auto auto auto;align-items:start!important;gap:18px 28px!important}body.dd-tier-layout main>h1{grid-column:1/-1;margin-bottom:0}body.dd-tier-layout main>.dd-tier-hero{grid-column:1;grid-row:2/span 30;align-self:start;position:sticky;top:20px;margin:0!important}body.dd-tier-layout main>.dd-account-nav{grid-column:2;grid-row:2;margin:0!important}body.dd-tier-layout main>[data-account-section]{grid-column:2;min-width:0;margin:0!important}body.dd-tier-layout main{grid-auto-rows:min-content}body.dd-tier-layout main>.dd-tier-hero{grid-row:2/span 2}body.dd-tier-layout main>.dd-account-nav{align-self:start}}@media(min-width:900px){body.dd-tier-layout main>.dd-account-nav{grid-row:2!important;position:relative!important;inset:auto!important}body.dd-tier-layout main>[data-account-section]{grid-row:auto!important;position:relative!important;inset:auto!important}body.dd-tier-layout main{grid-auto-flow:row!important;grid-template-rows:auto auto!important}body.dd-tier-layout main>.dd-tier-hero{grid-row:2/span 2!important}body.dd-tier-layout main>[data-account-section]:not([hidden]){align-self:start}}@media(min-width:900px){body.dd-tier-layout main{display:block!important;position:relative!important;padding-left:calc(340px + 28px + 18px)!important;min-height:420px}body.dd-tier-layout main>h1{margin-left:-368px;margin-bottom:20px}body.dd-tier-layout main>.dd-tier-hero{position:absolute!important;left:18px;top:76px;width:340px;box-sizing:border-box}body.dd-tier-layout main>.dd-account-nav{display:flex!important;margin:0 0 18px!important}body.dd-tier-layout main>[data-account-section]{width:100%!important;box-sizing:border-box;margin:0 0 16px!important;float:none!important;position:relative!important}body.dd-tier-layout main>#ddVipLogin{padding:18px;border:1px solid var(--border,#8885);border-radius:16px}body.dd-tier-layout main>.dd-privacy-premium{margin-top:0!important}}.dd-tier-hero[data-pending=true]{min-height:280px;background:linear-gradient(110deg,#7772,#9994,#7772)!important;box-shadow:none!important;border-color:#8885!important;position:relative}.dd-tier-hero[data-pending=true]>*{visibility:hidden}.dd-tier-hero[data-pending=true]:after{content:attr(data-message);position:absolute;inset:0;display:grid;place-items:center;color:inherit;font-weight:650}.dd-account-boot .dd-tier-hero:not([data-pending]){visibility:hidden}`;style.textContent+='\nbody.dd-tier-layout .dd-account-nav{grid-template-columns:repeat(5,minmax(0,1fr))!important}body.dd-tier-layout .dd-account-nav button{min-width:0;flex:1;padding-inline:4px}body.dd-tier-layout[data-account-tab=Account] #ddVipLogin{display:block!important}body.dd-tier-layout #ddVipLogin{padding:clamp(20px,4vw,36px);border:1px solid var(--border,#8885);border-radius:20px;margin-bottom:18px}body.dd-tier-layout #ddVipLogin h3{font-size:clamp(22px,3vw,30px);margin:0 0 8px}body.dd-tier-layout #ddVipLogin input{min-height:52px;border-radius:12px}body.dd-tier-layout #ddVipLogin button{min-height:48px;border-radius:12px}body.dd-tier-layout #ddVipLogin .dd-login-intro{opacity:.85;margin:0 0 20px}body.dd-tier-layout #ddVipLogin .dd-login-note{font-size:13px;opacity:.8;margin-top:12px}body.dd-tier-layout #vipCode{letter-spacing:.25em;font-size:22px}';document.head.append(style);
const hero=document.createElement('section');hero.className='dd-tier-hero';hero.dataset.tier='basic';hero.innerHTML='<div class="dd-tier-watermark" aria-hidden="true"></div><div class="dd-hero-brand"><img src="/done-deal-mark.png" alt=""><div>DONE<span class="dd-brand-accent">DEAL</span><small>MEMBER CARD</small></div></div><div data-profile-slot></div><div data-tier-label style="font-weight:750"></div><div data-points-label style="font-size:13px;margin-top:12px"></div><div class="dd-hero-balance"></div><div class="dd-hero-progress" hidden><div data-progress-label></div><progress max="1" value="0" aria-label="VIP tier progress"></progress></div>';
profile.before(hero);hero.querySelector('[data-profile-slot]').append(profile);
const nav=document.createElement('nav');nav.className='dd-account-nav';nav.setAttribute('aria-label','Account sections');hero.after(nav);
const tabs=[['Account','account'],['Vouchers','ticket'],['Orders','package'],['Points','coins'],['Settings','settings']];let selected='Account',signedIn=false;
const icons={account:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',ticket:'<path d="M3 8V5h18v3a4 4 0 0 0 0 8v3H3v-3a4 4 0 0 0 0-8Z"/><path d="M14 5v3m0 3v2m0 3v3"/>',package:'<path d="m3 7 9-5 9 5v10l-9 5-9-5Z M3 7l9 5 9-5 M12 12v10"/>',coins:'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 4 16 4 16 0V6 M4 12v6c0 4 16 4 16 0v-6"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/>'};
nav.setAttribute('role','tablist');
const rules=[['.dd-vip-vouchers','Vouchers'],['.dd-vip-dashboard,.dd-vip-catalogue','Points'],['main > section[aria-labelledby="historyTitle"]','Orders'],['.dd-privacy-premium,.dd-push-setting','Settings'],['.settings','Account'],['#ddVipLogin','Account']];
function sync(){for(const [selector,tab] of rules)for(const node of document.querySelectorAll(selector)){if(node.dataset.accountSection!==tab)node.dataset.accountSection=tab}document.body.dataset.accountTab=selected;for(const b of nav.children){const active=b.dataset.tab===selected;b.setAttribute('aria-selected',String(active));b.setAttribute('aria-current',String(active));b.tabIndex=active?0:-1}}
function select(tab){selected=tab;sync()}
for(const [label,icon] of tabs){const b=document.createElement('button');b.type='button';b.dataset.tab=label;b.setAttribute('role','tab');b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[icon]+'</svg><span>'+label+'</span>';b.onclick=()=>{select(label);navigator.vibrate?.(10)};b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const i=tabs.findIndex(t=>t[0]===selected),j=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length;select(tabs[j][0]);nav.children[j].focus()};nav.append(b)}
const badge=document.createElement('span');badge.className='dd-order-count';badge.hidden=true;nav.querySelector('[data-tab="Orders"]').append(badge);document.addEventListener('dd-order-unread',e=>{const n=Number(e.detail)||0;badge.textContent=n>99?'99+':String(n);badge.hidden=n<=0});let startY=null;main.addEventListener('touchstart',e=>{startY=window.scrollY<=0&&e.touches.length===1?e.touches[0].clientY:null},{passive:true});main.addEventListener('touchend',e=>{if(startY!==null&&e.changedTouches[0].clientY-startY>100&&window.scrollY<=0){document.dispatchEvent(new Event('dd-account-refresh'));}startY=null},{passive:true});new MutationObserver(sync).observe(main,{childList:true,subtree:true});sync();
const info=document.createElement('button');info.type='button';info.className='dd-tier-info';info.textContent='ⓘ';info.setAttribute('aria-label','Membership details');const details=document.createElement('dialog');details.className='dd-tier-details';const heading=document.createElement('h2');heading.textContent='Membership details';const description=document.createElement('p');const close=document.createElement('button');close.type='button';close.textContent='Close';close.onclick=()=>details.close();details.append(heading,description,close);hero.append(info,details);info.onclick=()=>details.showModal();let concealed=false;try{concealed=localStorage.getItem('dd-hide-points')==='1'}catch{}const eye=document.createElement('button');eye.type='button';eye.className='dd-balance-eye';hero.querySelector('.dd-hero-balance').after(eye);function privacy(){document.body.classList.toggle('dd-hide-points',concealed);eye.innerHTML=concealed?'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l18 18M10 10a3 3 0 0 0 4 4M2 12s4-7 10-7 10 7 10 7-1 2-3 4M6 6c-3 2-4 6-4 6s4 7 10 7c2 0 3-.5 4-1"/></svg>':'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';eye.setAttribute('aria-label',concealed?'Show points':'Hide points');eye.setAttribute('aria-pressed',String(concealed));}eye.onclick=()=>{concealed=!concealed;try{localStorage.setItem('dd-hide-points',concealed?'1':'0')}catch{}privacy()};privacy();function render(m){if(m?.loading||m?.error){hero.dataset.pending='true';hero.setAttribute('aria-busy',String(!!m.loading));hero.dataset.message=m.error?'Membership unavailable. Refresh to retry.':'Loading membership…';return}delete hero.dataset.pending;hero.removeAttribute('aria-busy');document.documentElement.classList.remove('dd-account-boot');const tier=m?.active&&['silver','gold','platinum','elite'].includes(m.tier)?m.tier:'basic';if(m?.active&&!signedIn){signedIn=true;select('Account')}else if(!m?.active){signedIn=false;select('Account')}hero.dataset.tier=tier;document.body.dataset.membershipTier=tier;const label=({basic:'Guest',silver:'Silver VIP',gold:'Gold VIP',platinum:'Platinum VIP',elite:'Black Elite'})[tier];hero.querySelector('.dd-tier-watermark').textContent=tier==='basic'?'DD':label.split(' ')[0].toUpperCase();const tierLabel=hero.querySelector('[data-tier-label]');tierLabel.textContent=label;if(tier==='elite'){const crown=document.createElementNS('http://www.w3.org/2000/svg','svg');crown.setAttribute('viewBox','0 0 24 24');crown.setAttribute('class','dd-tier-crown');crown.setAttribute('aria-hidden','true');crown.innerHTML='<path d="M3 6l5 5 4-7 4 7 5-5-3 12H6Z M6 21h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>';tierLabel.prepend(crown)}hero.querySelector('[data-points-label]').textContent=tier==='basic'?'Membership':'Available rewards points';hero.querySelector('.dd-hero-balance').textContent=tier==='basic'?'Basic':m.spendable_points==null?'Unavailable':Number(m.spendable_points).toLocaleString('en-PH')+' pts';const p=hero.querySelector('.dd-hero-progress');eye.hidden=tier==='basic';info.hidden=tier==='basic';description.textContent=label+' · Cashback rate: '+(Number(m?.earn_bps||0)/100)+'% in rewards points · Free membership'+(tier==='elite'?' · Invitation only':m?.next_tier?' · Next tier: '+m.next_tier.label+' at '+m.next_tier.qualifying_points+' qualifying points':'');p.hidden=true;if(tier!=='basic'){const bar=p.querySelector('progress');bar.hidden=!m.next_tier;p.querySelector('[data-progress-label]').textContent=m.next_tier?label+' → '+m.next_tier.label+' · '+Number(m.qualifying_points||0).toLocaleString('en-PH')+' / '+Number(m.next_tier.qualifying_points).toLocaleString('en-PH')+' pts':m.earn_bps/100+'% cashback rate · '+(tier==='elite'?'Invitation-only membership':'VIP benefits');if(m.next_tier){bar.max=Math.max(1,m.next_tier.qualifying_points);bar.value=Math.max(0,Math.min(bar.max,m.qualifying_points||0))}}}
document.body.classList.add('dd-tier-layout');document.addEventListener('dd-membership-view',e=>render(e.detail));render({loading:true});
})();