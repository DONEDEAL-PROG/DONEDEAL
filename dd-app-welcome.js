(()=>{'use strict';if(!(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)||!matchMedia('(max-width:767px)').matches)return;const main=document.querySelector('main#home');if(!main)return;
const section=document.createElement('section');section.className='dd-app-welcome';section.hidden=true;section.setAttribute('aria-label','Your DONEDEAL welcome');const style=document.createElement('style');style.textContent='.dd-app-welcome{--glow:#ff3993;--dd-page-text:#fff;--dd-page-muted:#eee;position:relative;isolation:isolate;overflow:hidden;box-sizing:border-box;margin:10px auto 14px;width:calc(100% - 24px);max-width:680px;min-height:116px;padding:16px 43% 16px 18px;border:1px solid var(--glow);border-radius:19px;background:radial-gradient(ellipse at 90% 0%,#b9256555,transparent 55%),linear-gradient(145deg,#35232f,#08080d 46%,#25101e);color:#fff;box-shadow:inset 0 2px 5px #ffffff70,0 0 12px #ff399330;font:500 13px/1.35 system-ui}.dd-app-welcome[hidden]{display:none!important}.dd-app-welcome:before{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(90deg,#08080dcc 0%,#08080db8 57%,transparent 73%),linear-gradient(155deg,#fff2,transparent 35%),radial-gradient(ellipse at 65% 125%,transparent 48%,var(--glow) 49%,transparent 51%);pointer-events:none}.dd-app-welcome h2{font:800 clamp(17px,5vw,24px)/1.15 system-ui;margin:5px 0;color:var(--dd-page-text)!important;overflow-wrap:anywhere;text-shadow:0 2px 3px #000}.dd-app-welcome p{margin:0;color:var(--dd-page-muted)!important}.dd-app-welcome svg{position:absolute;right:3%;top:12%;width:30%;height:76%;filter:drop-shadow(0 0 8px var(--glow))}.dd-app-welcome[data-tier=silver]{--glow:#e4d7ff}.dd-app-welcome[data-tier=gold]{--glow:#f0cd80}.dd-app-welcome[data-tier=platinum]{--glow:#c68aff}';document.head.append(style);
const greeting=document.createElement('p'),title=document.createElement('h2'),note=document.createElement('p');section.append(greeting,title,note);const art=document.createElementNS('http://www.w3.org/2000/svg','svg');art.setAttribute('viewBox','0 0 120 100');art.setAttribute('aria-hidden','true');art.innerHTML='<defs><linearGradient id="ddCrownMetal" x2="0.8" y2="1"><stop stop-color="#fff"/><stop offset=".23" stop-color="#777"/><stop offset=".45" stop-color="#15151a"/><stop offset=".65" stop-color="#eee"/><stop offset="1" stop-color="#333"/></linearGradient></defs><ellipse cx="60" cy="88" rx="43" ry="8" fill="#08080b" stroke="var(--glow)"/><path d="M19 30Q30 43 43 53L60 10 77 53Q90 43 101 30L91 77Q60 89 29 77Z" fill="url(#ddCrownMetal)" stroke="#fff" stroke-width="1.5"/><path d="M29 67Q60 78 91 67L91 77Q60 89 29 77Z" fill="var(--glow)" stroke="#fff"/><path d="M60 40l8 12-8 12-8-12z" fill="var(--glow)" stroke="#fff"/><g fill="var(--glow)" stroke="#fff"><circle cx="19" cy="30" r="4"/><circle cx="60" cy="10" r="4"/><circle cx="101" cy="30" r="4"/></g>';section.append(art);const crown=document.createElement('img');crown.alt='';crown.setAttribute('aria-hidden','true');crown.style.cssText='position:absolute;right:0;top:0;width:42%;height:100%;object-fit:contain;mask-image:linear-gradient(to right,transparent,#000 15%);pointer-events:none';crown.hidden=true;crown.onload=()=>{crown.hidden=false;art.style.display='none'};crown.onerror=()=>{crown.hidden=true;art.style.display=''};section.append(crown);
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
    const [membershipResponse,sessionResponse]=await Promise.all([
      fetch('/api/vip/membership',options),fetch('/api/vip/session',options)
    ]);
    if(n!==rev)return;
    const [membershipData,session]=await Promise.all([
      membershipResponse.ok?membershipResponse.json():null,
      sessionResponse.ok?sessionResponse.json():null
    ]);
    if(n!==rev)return;
    const membership=membershipData?.membership;
    const active=membership?.active&&Object.hasOwn(labels,membership.tier);
    section.dataset.tier=active?membership.tier:session?.authenticated?'basic':'guest';
    const h=new Date().getHours();
    greeting.textContent=h<12?'Good morning,':h<18?'Good afternoon,':'Good evening,';
    title.textContent=welcomeTitle(membership,session);
    note.textContent=active?tierNotes[membership.tier]:session?.authenticated?'Thanks for being with DONEDEAL.':'Your next upgrade starts here.';
    art.style.display='';
    crown.hidden=true;
    crown.src='/pwa/crown-'+(active?membership.tier:'basic')+'.webp';
    section.hidden=false;
    place();
  }catch{}
}
refresh();window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh()});})();