(()=>{'use strict';if(!(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)||!matchMedia('(max-width:767px)').matches)return;const main=document.querySelector('main#home');if(!main)return;
const section=document.createElement('section');
section.className='dd-app-welcome';
section.hidden=true;
section.setAttribute('aria-label','Your DONEDEAL welcome');
const style=document.createElement('style');
style.textContent=`
.dd-app-welcome{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,36%);align-items:center;gap:8px;position:relative;box-sizing:border-box;margin:6px auto 10px;width:calc(100% - 24px);max-width:680px;min-height:76px;padding:9px 11px 9px 15px;border:1px solid #63505d;border-radius:16px;background:radial-gradient(ellipse at 83% 5%,#76375066,transparent 70%),linear-gradient(135deg,#18171d,#111117);color:#fff;font:500 13px/1.35 system-ui}
.dd-app-welcome[hidden],.dd-welcome-member-card[hidden]{display:none!important}
.dd-app-welcome:not([data-member-card]){grid-template-columns:1fr}
.dd-app-welcome h2{font:800 clamp(16px,4.4vw,21px)/1.18 system-ui;margin:0 0 3px;color:#fff!important;-webkit-text-fill-color:#fff!important;overflow-wrap:anywhere}
.dd-app-welcome p{margin:0;color:#ecc7da!important;-webkit-text-fill-color:#ecc7da!important}
.dd-welcome-member-card{box-sizing:border-box;width:100%;aspect-ratio:1.586;min-width:0;display:grid;grid-template-rows:1fr 1fr;gap:3px;align-items:center;padding:5%;border:1px solid var(--welcome-edge);border-radius:5% / 8%;background:var(--welcome-art) center/100% 100% no-repeat var(--welcome-base);color:var(--welcome-ink);box-shadow:0 3px 9px #0007}
.dd-welcome-member-card[data-tier=elite]{--welcome-art:url('/dd-luxury-card-art.svg');--welcome-base:#111;--welcome-edge:#bc9b57;--welcome-ink:#fff0cb}
.dd-welcome-member-card[data-tier=gold]{--welcome-art:url('/dd-luxury-card-art-gold.svg');--welcome-base:#d4a343;--welcome-edge:#ecd27e;--welcome-ink:#241403}
.dd-welcome-member-card[data-tier=platinum]{--welcome-art:url('/dd-luxury-card-art-platinum.svg');--welcome-base:#c5d2e0;--welcome-edge:#f1f8ff;--welcome-ink:#14273a}
.dd-welcome-member-card[data-tier=silver]{--welcome-art:url('/dd-luxury-card-art-platinum.svg');--welcome-base:#b5b8bd;--welcome-edge:#f5f5f5;--welcome-ink:#171b23;background-blend-mode:luminosity}
.dd-welcome-card-brand{display:flex;align-items:center;gap:3px;font-size:clamp(6px,1.75vw,10px);font-weight:850;line-height:1}
.dd-welcome-card-brand img{width:16%;height:auto}
.dd-welcome-card-tier{align-self:start;text-align:center;font-size:clamp(6px,1.7vw,10px);font-weight:850;letter-spacing:.06em;text-transform:uppercase}
html[data-dd-store-theme=light] .dd-app-welcome{border-color:#d5a9bf;background:radial-gradient(ellipse at 92% 0%,#efc1d7,transparent 73%),#fff5fa}
html[data-dd-store-theme=light] .dd-app-welcome h2{color:#301925!important;-webkit-text-fill-color:#301925!important}
html[data-dd-store-theme=light] .dd-app-welcome p{color:#6e3955!important;-webkit-text-fill-color:#6e3955!important}
`;
document.head.append(style);
const copy=document.createElement('div'),title=document.createElement('h2'),note=document.createElement('p');
copy.append(title,note);
const memberCard=document.createElement('div');
memberCard.className='dd-welcome-member-card';
memberCard.hidden=true;
memberCard.setAttribute('role','img');
memberCard.innerHTML='<span class="dd-welcome-card-brand" aria-hidden="true"><img src="/mark-compact.webp" alt="">DONEDEAL</span><span class="dd-welcome-card-tier" aria-hidden="true"></span>';
const cardTier=memberCard.querySelector('.dd-welcome-card-tier');
section.append(copy,memberCard);
function place(){const anchor=main.querySelector('.dd-app-menu-row')||main.querySelector('.dd-app-search');if(anchor&&anchor.nextElementSibling!==section)anchor.after(section)}const observer=new MutationObserver(place);observer.observe(main,{childList:true,subtree:true});place();
function assignedCardholderName(session){
  const id=session?.customer?.id;
  if(session?.authenticated!==true||typeof id!=='string'||!id)return '';
  try{
    return (localStorage.getItem('dd-member-name:'+id)||'').trim().slice(0,120);
  }catch{
    return '';
  }
}

const labels={silver:'Silver VIP',gold:'Gold VIP',platinum:'Platinum VIP',elite:'Black Elite'};
const tierNotes={silver:'Your next upgrade awaits.',gold:'More rewards await.',platinum:'A higher level of rewards.',elite:'Exclusivity is yours.'};
function welcomeTitle(membership,session){
  const tier=membership?.active&&Object.hasOwn(labels,membership.tier)?membership.tier:null;
  if(tier){
    const cardholder=assignedCardholderName(session);
    return 'Welcome back, '+(cardholder||labels[tier]+' member')+'!';
  }
  if(!session?.authenticated)return 'Welcome to DONEDEAL!';
  const profileName=typeof session.customer?.name==='string'
    ? session.customer.name.trim().split(/\s+/)[0].slice(0,40) : '';
  return 'Welcome back, '+(profileName||'Basic member')+'!';
}

let rev=0;
async function refresh(){
  const n=++rev;
  section.hidden=true;
  try{
    const options={credentials:'same-origin',cache:'no-store'};
    const session=await (window.DDReadStoreSession?.()||fetch('/api/vip/session',options)
      .then(response=>response.ok?response.json():null));
    if(n!==rev)return;
    let membershipData=null;
    if(session?.vip_linked===true){
      const response=await fetch('/api/vip/membership',options);
      if(response.ok)membershipData=await response.json();
    }
    if(n!==rev)return;
    const membership=membershipData?.membership;
    const active=membership?.active&&Object.hasOwn(labels,membership.tier);
    section.dataset.tier=active?membership.tier:session?.authenticated?'basic':'guest';
    title.textContent=welcomeTitle(membership,session);
    note.textContent=active?tierNotes[membership.tier]:session?.authenticated?'Thanks for being with DONEDEAL.':'Your next upgrade starts here.';
    memberCard.hidden=!active;
    section.toggleAttribute('data-member-card',!!active);
    if(active){
      memberCard.dataset.tier=membership.tier;
      memberCard.setAttribute('aria-label',labels[membership.tier]+' membership card');
      cardTier.textContent=labels[membership.tier];
    }
    section.hidden=false;
    place();
  }catch{}
}
refresh();window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh()});})();