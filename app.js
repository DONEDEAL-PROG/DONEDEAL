
(function installGrandCartCelebration(){
 const style=document.createElement('style');
 style.id='dd-grand-cart-animation';
 style.textContent=`
 #ddCelebration{background:radial-gradient(circle at 50% 43%,#64183b88 0%,#110b15ed 62%,#08070aef 100%)!important;backdrop-filter:blur(14px)!important}
 #ddCelebration .dd-celebrate-card{width:min(94vw,510px)!important;min-height:405px;padding:49px 26px 38px!important;border:2px solid #ff64aeaa!important;border-radius:32px!important;box-shadow:0 0 0 1px #ffb6db22,0 0 65px #f3238580,0 35px 100px #000c!important;background:radial-gradient(ellipse at 50% 8%,#69254d 0%,#322034 45%,#17141e 100%)!important}
 #ddCelebration.dd-celebrate-show .dd-celebrate-card{animation:ddGrandCard 1.15s cubic-bezier(.16,1,.3,1) both!important}
 #ddCelebration .dd-bag{width:135px!important;height:145px!important;filter:drop-shadow(0 10px 18px #ff2f9388)}
 #ddCelebration.dd-celebrate-show .dd-bag{animation:ddGrandBag 1.65s cubic-bezier(.22,.85,.24,1.15) both!important}
 #ddCelebration .dd-celebrate-title{font-size:clamp(29px,7.3vw,44px)!important;font-weight:1000!important;line-height:1.08!important;letter-spacing:-.035em!important;color:#fff!important;text-shadow:0 4px 0 #9e205b,0 10px 30px #ff399d9e!important}
 #ddCelebration.dd-celebrate-show .dd-celebrate-title{animation:ddGrandTitle 1.45s cubic-bezier(.18,.9,.25,1.18) .22s both!important}
 #ddCelebration .dd-celebrate-detail{font-size:16px!important;margin-top:23px!important}
 #ddCelebration .dd-celebrate-sub{font-size:14px!important;margin-top:12px!important}
 #ddCelebration .dd-celebrate-progress{height:5px!important;background:linear-gradient(90deg,#ff65ae,#ffcbec,#ff65ae)!important;box-shadow:0 0 17px #ff66ad99}
 #ddCelebration.dd-celebrate-show .dd-celebrate-progress{animation:ddCartProgress 3.6s linear both!important}
 #ddCelebration .dd-grand-halo{position:absolute;z-index:0;left:50%;top:28%;width:250px;height:250px;border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(circle,#ff75bd55 0%,#f82c8c26 45%,transparent 72%);pointer-events:none}
 #ddCelebration.dd-celebrate-show .dd-grand-halo{animation:ddGrandHalo 2.1s ease-out both}
 #ddCelebration .dd-grand-sparkles{position:absolute;z-index:1;inset:0;pointer-events:none;background-image:radial-gradient(circle,#fff 0 2px,transparent 3px),radial-gradient(circle,#ffd37d 0 3px,transparent 4px),radial-gradient(circle,#ff77bc 0 2px,transparent 3px);background-size:47px 59px,69px 71px,83px 91px;background-position:12px 4px,31px 26px,4px 50px;opacity:0}
 #ddCelebration.dd-celebrate-show .dd-grand-sparkles{animation:ddGrandSparkles 2.5s ease-out .2s both}
 #ddCelebration.dd-celebrate-show .dd-confetti{animation:ddGrandConfetti 2.4s ease-out .25s both!important}
 @keyframes ddGrandCard{0%{opacity:0;transform:translateY(100px) scale(.6) rotate(-5deg)}48%{opacity:1;transform:translateY(-20px) scale(1.075) rotate(2deg)}68%{transform:translateY(12px) scale(.965) rotate(-1deg)}84%{transform:translateY(-6px) scale(1.025)}100%{opacity:1;transform:none}}
 @keyframes ddGrandBag{0%{opacity:0;transform:translateY(-170px) scale(.5) rotate(-20deg)}30%{opacity:1;transform:translateY(27px) scale(1.15) rotate(12deg)}49%{transform:translateY(-35px) scale(.9) rotate(-9deg)}66%{transform:translateY(16px) scale(1.08) rotate(6deg)}80%{transform:translateY(-9px) scale(.97) rotate(-3deg)}92%{transform:translateY(3px)}100%{opacity:1;transform:none}}
 @keyframes ddGrandTitle{0%{opacity:0;transform:translateY(-120px) scale(.5) rotate(-7deg)}32%{opacity:1;transform:translateY(23px) scale(1.17) rotate(3deg)}51%{transform:translateY(-30px) scale(.88) rotate(-2deg)}70%{transform:translateY(14px) scale(1.08)}85%{transform:translateY(-6px) scale(.98)}100%{opacity:1;transform:none}}
 @keyframes ddGrandHalo{0%{opacity:0;transform:translate(-50%,-50%) scale(.2)}40%{opacity:1;transform:translate(-50%,-50%) scale(1.4)}100%{opacity:.5;transform:translate(-50%,-50%) scale(1.1)}}
 @keyframes ddGrandSparkles{0%{opacity:0;transform:scale(.7) rotate(-8deg)}35%{opacity:1;transform:scale(1.1) rotate(5deg)}100%{opacity:.25;transform:scale(1.3) rotate(15deg)}}
 @keyframes ddGrandConfetti{0%{opacity:0;transform:translateY(-65px) scale(.65)}20%{opacity:1}85%{opacity:.7}100%{opacity:0;transform:translateY(125px) scale(1.3)}}
 @media(prefers-reduced-motion:reduce){#ddCelebration.dd-celebrate-show .dd-celebrate-card,#ddCelebration.dd-celebrate-show .dd-bag,#ddCelebration.dd-celebrate-show .dd-celebrate-title,#ddCelebration.dd-celebrate-show .dd-grand-halo,#ddCelebration.dd-celebrate-show .dd-grand-sparkles,#ddCelebration.dd-celebrate-show .dd-confetti,#ddCelebration.dd-celebrate-show .dd-celebrate-progress{animation:none!important;opacity:1;transform:none}}
 `;
 document.head.appendChild(style);
})();


(function installCartCelebrationStyles(){
 if(document.getElementById('dd-cart-celebration-styles'))return;
 const st=document.createElement('style');
 st.id='dd-cart-celebration-styles';
 st.textContent=`
 #ddCelebration{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;background:rgba(8,7,13,.76);backdrop-filter:blur(9px);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .2s,visibility .2s}
 #ddCelebration.dd-celebrate-show{opacity:1;visibility:visible;pointer-events:auto}
 .dd-celebrate-card{position:relative;isolation:isolate;overflow:hidden;width:min(92vw,430px);padding:36px 25px 30px;text-align:center;color:#fff;background:linear-gradient(155deg,#302633,#17151e);border:1px solid #fa67ac77;border-radius:25px;box-shadow:0 26px 85px #000a;transform:scale(.75) translateY(55px);opacity:0}
 .dd-celebrate-show .dd-celebrate-card{animation:ddCartCardPop .85s cubic-bezier(.2,.8,.25,1.15) both}
 .dd-bag{position:relative;z-index:2;margin:0 auto 13px;width:120px;height:130px}
 .dd-celebrate-show .dd-bag{animation:ddCartBagBounce 1.05s cubic-bezier(.2,.9,.2,1.1) both}
 .dd-celebrate-title{position:relative;z-index:2;font-size:clamp(24px,6vw,35px);font-weight:900;letter-spacing:.025em;line-height:1.15;text-shadow:0 3px 16px #ff4a9c55}
 .dd-celebrate-show .dd-celebrate-title{animation:ddCartTitleBounce 1.05s cubic-bezier(.2,.8,.25,1.1) .1s both}
 .dd-celebrate-detail{position:relative;z-index:2;margin:15px auto 8px;font-size:14px;font-weight:600;overflow-wrap:anywhere;color:#ffc0dc}
 .dd-celebrate-sub{position:relative;z-index:2;font-size:13px;color:#d7cad5}
 .dd-celebrate-progress{height:4px;margin:24px auto 0;border-radius:8px;background:#ff438e;transform-origin:left}
 .dd-celebrate-show .dd-celebrate-progress{animation:ddCartProgress 2.2s linear both}
 .dd-confetti{position:absolute;inset:0;z-index:1;pointer-events:none;background-image:radial-gradient(circle,#ff65a8 3px,transparent 4px),radial-gradient(circle,#ffd77d 3px,transparent 4px),radial-gradient(circle,#a18bff 3px,transparent 4px);background-size:58px 75px,76px 68px,94px 85px;background-position:5px 15px,40px 5px,20px 55px;opacity:0}
 .dd-celebrate-show .dd-confetti{animation:ddCartConfetti 1.2s ease-out .12s both}
 .dd-cart-bounce{animation:ddCartCounter .6s ease both!important}
 .dd-click-ripple{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:#fff6;animation:ddCartRipple .65s ease-out forwards}
 .dd-fly-to-cart{position:fixed;z-index:2147483001;pointer-events:none;color:#fff;background:#ed3e89;border-radius:50%;width:30px;height:30px;display:grid;place-items:center;box-shadow:0 8px 25px #ed3e8977}
 @keyframes ddCartCardPop{0%{opacity:0;transform:scale(.75) translateY(55px)}55%{opacity:1;transform:scale(1.06) translateY(-9px)}75%{transform:scale(.97) translateY(4px)}100%{opacity:1;transform:scale(1) translateY(0)}}
 @keyframes ddCartBagBounce{0%{transform:translateY(-100px) rotate(-14deg);opacity:0}45%{transform:translateY(18px) rotate(8deg);opacity:1}65%{transform:translateY(-16px) rotate(-5deg)}83%{transform:translateY(7px) rotate(2deg)}100%{transform:translateY(0);opacity:1}}
 @keyframes ddCartTitleBounce{0%{transform:translateY(-70px) scale(.75);opacity:0}40%{transform:translateY(13px) scale(1.08);opacity:1}65%{transform:translateY(-12px) scale(.96)}82%{transform:translateY(5px)}100%{transform:translateY(0);opacity:1}}
 @keyframes ddCartConfetti{0%{opacity:0;transform:translateY(-35px) scale(.8)}25%{opacity:.95}100%{opacity:0;transform:translateY(85px) scale(1.2)}}
 @keyframes ddCartProgress{from{transform:scaleX(1)}to{transform:scaleX(0)}}
 @keyframes ddCartCounter{0%,100%{transform:scale(1)}50%{transform:scale(1.4)}}
 @keyframes ddCartRipple{from{opacity:.8;transform:scale(.5)}to{opacity:0;transform:scale(1.7)}}
 @media(prefers-reduced-motion:reduce){.dd-celebrate-show .dd-celebrate-card{animation:none;opacity:1;transform:none}.dd-celebrate-show .dd-bag,.dd-celebrate-show .dd-celebrate-title,.dd-celebrate-show .dd-confetti,.dd-celebrate-show .dd-celebrate-progress{animation:none}.dd-celebrate-show .dd-celebrate-title{opacity:1}}
 `;
 document.head.appendChild(st);
})();

const entries={
Huawei:[
['Pura 80 Ultra','Photography flagship with advanced dual-telephoto imaging.','6.8-inch LTPO OLED • 50MP main • 100W wired charging','Flagship'],
['Pura 80 Pro','Premium camera phone with refined design and rapid charging.','6.8-inch LTPO OLED • 50MP main • 100W wired charging','Premium'],
['Mate X6','Book-style foldable built for multitasking and productivity.','7.93-inch inner OLED • 50MP main • 66W wired charging','Foldable'],
['Pura 70 Pro','Versatile flagship featuring a variable-aperture camera.','6.8-inch LTPO OLED • Kirin 9010 • 50MP main','Camera'],
['nova 13 Pro','Portrait-first design with advanced selfie capabilities.','6.76-inch OLED • 50MP main • 100W wired charging','Portrait']],
Samsung:[
['Galaxy S25 Ultra','S Pen flagship with a large display and pro-grade cameras.','6.9-inch AMOLED • Snapdragon 8 Elite for Galaxy • 200MP main','Flagship'],
['Galaxy S25+','Large-screen flagship for everyday creativity.','6.7-inch AMOLED • 50MP main • 4900mAh battery','Premium'],
['Galaxy S25','Compact flagship with powerful Galaxy AI features.','6.2-inch AMOLED • 50MP main • 4000mAh battery','Compact'],
['Galaxy Z Fold7','Large foldable screen for productivity and entertainment.','8.0-inch inner AMOLED • 200MP main • foldable','Foldable'],
['Galaxy Z Flip7','Pocket-sized flip design with a useful cover screen.','6.9-inch inner AMOLED • 4.1-inch cover • 50MP main','Foldable']],
OPPO:[
['Find X9 Pro','Premium imaging flagship with a large battery.','6.78-inch AMOLED • Dimensity 9500 • 200MP telephoto','Flagship'],
['Find X9','Balanced flagship with fast performance and photography.','6.59-inch AMOLED • Dimensity 9500 • 50MP main','Premium'],
['Find X8 Pro','Quad-camera flagship with advanced zoom features.','6.78-inch AMOLED • Dimensity 9400 • quad 50MP rear','Camera'],
['Find N5','Slim book-style foldable for productivity.','8.12-inch inner AMOLED • Snapdragon 8 Elite • foldable','Foldable'],
['Reno13 Pro','Stylish phone optimized for portraits and everyday use.','6.83-inch AMOLED • Dimensity 8350 • 50MP main','Portrait']],
vivo:[
['X300 Pro','High-end ZEISS imaging flagship with powerful zoom.','6.78-inch AMOLED • Dimensity 9500 • 200MP telephoto','Flagship'],
['X300','Compact premium phone focused on high-resolution photography.','6.31-inch AMOLED • Dimensity 9500 • 200MP main','Compact'],
['X200 Pro','ZEISS photography flagship with long-range telephoto.','6.78-inch AMOLED • Dimensity 9400 • 200MP telephoto','Camera'],
['X200','Balanced flagship with strong camera performance.','6.67-inch AMOLED • Dimensity 9400 • 50MP main','Premium'],
['V60','Portrait-focused mid-premium smartphone with long battery life.','6.77-inch AMOLED • Snapdragon 7 Gen 4 • 6500mAh','Portrait']],
Xiaomi:[
['17 Ultra','Leica photography flagship with advanced optical zoom.','6.9-inch AMOLED • Snapdragon 8 Elite Gen 5 • 200MP telephoto','Flagship'],
['17 Pro Max','Large flagship featuring a secondary rear display.','6.9-inch AMOLED • Snapdragon 8 Elite Gen 5 • rear display','Premium'],
['15 Ultra','Leica camera flagship for serious mobile photography.','6.73-inch AMOLED • Snapdragon 8 Elite • 200MP telephoto','Camera'],
['15','Compact flagship with Leica camera tuning.','6.36-inch AMOLED • Snapdragon 8 Elite • 50MP main','Compact'],
['14T Pro','Performance-focused phone with fast charging.','6.67-inch AMOLED • Dimensity 9300+ • 50MP main','Performance']],
Apple:[
['iPhone 17 Pro Max','Large Pro iPhone for photography and professional video.','6.9-inch OLED ProMotion • A19 Pro • triple 48MP rear','Flagship'],
['iPhone 17 Pro','Powerful Pro iPhone in a more compact form.','6.3-inch OLED ProMotion • A19 Pro • triple 48MP rear','Premium'],
['iPhone Air','Remarkably thin iPhone with premium performance.','6.5-inch OLED ProMotion • A19 Pro • 48MP main','Slim'],
['iPhone 17','Everyday iPhone with a smooth ProMotion display.','6.3-inch OLED ProMotion • A19 • dual 48MP rear','Popular'],
['iPhone 16 Pro Max','Previous-generation Pro Max with strong video capabilities.','6.9-inch OLED ProMotion • A18 Pro • 48MP main','Premium'],
['iPhone 16 Pro','Compact professional iPhone with Camera Control.','6.3-inch OLED ProMotion • A18 Pro • 48MP main','Camera'],
['iPhone 16 Plus','Large-screen everyday iPhone with excellent battery life.','6.7-inch OLED • A18 • 48MP main','Large screen'],
['iPhone 16','Well-rounded iPhone with Apple Intelligence support.','6.1-inch OLED • A18 • 48MP main','Popular'],
['iPhone 16e','Affordable entry into modern iPhone features.','6.1-inch OLED • A18 • 48MP main','Value'],
['iPhone 15','Modern iPhone with Dynamic Island and USB-C.','6.1-inch OLED • A16 Bionic • 48MP main','Value']]
};
// Philippine SRP configuration. Enter only verified official Philippine SRPs.
// Format: 'Apple-0': { amount: 0, variant: '256GB', source: 'Official PH link' }
// Unverified prices deliberately remain unlisted.
const philippineSRP = {};
const specificationLabels = {
  'inch':'Display', 'OLED':'Display', 'AMOLED':'Display',
  'Snapdragon':'Processor', 'Dimensity':'Processor', 'Kirin':'Processor', 'Bionic':'Processor',
  'MP':'Camera', 'mAh':'Battery', 'charging':'Charging', 'foldable':'Form factor',
  'rear display':'Secondary display'
};
function parseSpecs(p){
  const parts=p.spec.split(' • ').filter(Boolean);
  const result=[];
  for(const part of parts){
    let label='Feature';
    if(/inch|OLED|AMOLED|ProMotion|inner/i.test(part))label='Display';
    else if(/Snapdragon|Dimensity|Kirin|Bionic|\bA1[89]\b/i.test(part))label='Processor';
    else if(/MP|telephoto|camera/i.test(part))label='Camera';
    else if(/mAh/i.test(part))label='Battery';
    else if(/charging|\b[0-9]+W\b/i.test(part))label='Charging';
    else if(/foldable/i.test(part))label='Form factor';
    else if(/rear display/i.test(part))label='Secondary display';
    result.push({label,value:part});
  }
  result.push({label:'Storage & RAM',value:'Select the Philippine variant; exact configurations to be confirmed'});
  result.push({label:'Connectivity',value:'Regional network bands and SIM support to be confirmed'});
  result.push({label:'Warranty',value:'Confirm official Philippine warranty and included accessories'});
  return result;
}
function srpFor(p){return philippineSRP[p.id] || null;}
function productPrice(p){const v=variantList(p)[0];return v?v[1]:null;}

// Philippine published SRPs by specific memory variant (not live selling prices).
const phVariants = {"Samsung-0": [["12GB / 256GB", 83190], ["12GB / 512GB", 97790], ["12GB / 1TB", 112390]], "Samsung-1": [["12GB / 256GB", 70790], ["12GB / 512GB", 80090]], "Samsung-2": [["12GB / 256GB", 54090], ["12GB / 512GB", 68690]], "Samsung-3": [["12GB / 256GB", 117590], ["12GB / 512GB", 132090], ["16GB / 1TB", 153990]], "Samsung-4": [["12GB / 256GB", 73890], ["12GB / 512GB", 88390]], "Apple-3": [["256GB", 69990]], "Huawei-0": [["16GB / 512GB", 89999]], "Huawei-1": [["12GB / 512GB", 59999]]};
const verifiedSpecs = {"Huawei-0": {"Display":"6.8-inch LTPO OLED, 1–120Hz, 2848 × 1276","Processor":"Kirin 9020 octa-core","RAM":"16GB","Storage":"512GB","Rear cameras":"50MP 1-inch main + 40MP ultrawide + 50MP telephoto + 12.5MP telephoto","Front camera":"13MP","Battery":"5,170mAh rated","Charging":"100W wired / 80W wireless","Connectivity":"4G LTE, Wi-Fi, Bluetooth, NFC; SIM support depends on variant","Operating system":"EMUI 15.0","Other features":"IP68/IP69, dual telephoto optical zoom"},"Huawei-1":{"Display":"6.8-inch LTPO OLED","Processor":"Kirin 9020","RAM":"12GB","Storage":"512GB","Battery":"5,170mAh rated","Charging":"100W wired"},"Samsung-0": {"Display": "6.9-inch Dynamic AMOLED 2X, 120Hz", "Processor": "Snapdragon 8 Elite for Galaxy", "RAM": "12GB", "Rear cameras": "200MP main + 50MP ultrawide + 50MP telephoto + 10MP telephoto", "Front camera": "12MP", "Battery": "5,000mAh", "Charging": "45W wired", "Connectivity": "5G, Wi-Fi 7, Bluetooth", "Operating system": "Android / One UI", "Other features": "Integrated S Pen, IP68"}, "Samsung-1": {"Display": "6.7-inch Dynamic AMOLED 2X", "Rear camera": "50MP main", "Battery": "4,900mAh", "Operating system": "Android / One UI"}, "Samsung-2": {"Display": "6.2-inch Dynamic AMOLED 2X", "Rear camera": "50MP main", "Battery": "4,000mAh", "Operating system": "Android / One UI"}, "Samsung-3": {"Display": "8.0-inch foldable AMOLED inner display", "Rear camera": "200MP main", "Form factor": "Book-style foldable"}, "Samsung-4": {"Display": "6.9-inch inner AMOLED + 4.1-inch cover", "Rear camera": "50MP main", "Form factor": "Flip foldable"}};
const phSources = {'Samsung':'https://hptotosamsung.com/ph/trade-in/','Apple':'https://www.apple.com/ph/shop/buy-iphone','Huawei':'https://consumer.huawei.com/ph/phones/'};

const liveVariants = {};
const productImages = {};
const liveStock = {};
let catalogStockLoaded = false;

const ddColorMeta=Object.create(null);
let catalogRequest;
window.DDLoadCatalog = function () {
  if (!catalogRequest) {
    catalogRequest = fetch("/api/catalog", {cache: "no-store"})
      .then(response => {
        if (!response.ok) throw new Error("Catalog unavailable");
        return response.json();
      })
      .catch(error => {
        catalogRequest = null;
        throw error;
      });
  }
  return catalogRequest;
};

async function loadLiveVariants() {
  try {
    const data = await window.DDLoadCatalog();

    // D1 is the storefront source of truth. Keep the existing product metadata
    // for known IDs, but build the visible product list from enabled D1 rows.
    const catalogProducts = new Map();
    const originalProducts = new Map(products.map(p => [p.id, p]));
    const clean = value => String(value ?? '').replace(/[<>"'`]/g, '').trim();
    const knownBrands = Object.keys(entries);

    for (const product of data.products || []) {
      if (typeof product.sku !== 'string') continue;
      const split = product.sku.lastIndexOf('::');
      if (split <= 0) continue;
      const id = product.sku.slice(0, split);
      if (!/^[A-Za-z0-9_-]+$/.test(id)) continue;
      const fullName = clean(product.name || product.model || '');
      const brand = knownBrands.find(b => fullName.toLowerCase().startsWith(b.toLowerCase() + ' '))
        || knownBrands.find(b => b.toLowerCase() === clean(product.brand).toLowerCase())
        || clean(product.brand) || 'Other';
      const model = clean(product.model) || (
        fullName.toLowerCase().startsWith(brand.toLowerCase() + ' ')
          ? fullName.slice(brand.length).trim() : fullName
      );
      if (!model) continue;
      if (!catalogProducts.has(id)) {
        const existing = originalProducts.get(id);
        catalogProducts.set(id, {
          id, brand, name: model,
          desc: clean(product.description) || existing?.desc || '',
          spec: existing?.spec || '',
          tag: existing?.tag || 'Available',
          price: null
        });
      }
    }

    for (const product of data.products || []) {
      liveStock[product.sku] = Math.max(0,Number(product.stock)||0);
      const separator = product.sku.lastIndexOf("::");
      if (separator === -1) continue;

      const productId = product.sku.slice(0, separator);
      const variant = product.variant;
      if(product.color_name && /^#[0-9a-f]{6}$/i.test(product.color_hex||'')) ddColorMeta[product.sku]={name:clean(product.color_name),hex:product.color_hex,storage:clean(product.storage_label),image:/^products\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(product.image_key||'')?'/api/images/'+product.image_key:null};
      const price = product.price_centavos / 100;

      if (!liveVariants[productId]) {
        liveVariants[productId] = [];
      }

      liveVariants[productId].push([variant, price]);
      if (
        typeof product.image_key === "string" &&
        /^products\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(product.image_key)
      ) {
        productImages[productId] = "/api/images/" + product.image_key;
      }
    }

    // Only show products present in the live catalog. Preserve IDs so
    // existing cart, wishlist and checkout behavior continues to use D1 SKUs.
    products = Array.from(catalogProducts.values());
    Object.assign(phVariants, liveVariants);
    catalogStockLoaded = true;

    console.log("Done Deal catalog loaded from D1");
  } catch (error) {
    console.error("Unable to load live catalog:", error);
  }
}

function variantList(p) {
  return catalogStockLoaded ? (liveVariants[p.id] || []) : [];
}

const chosenStorage={};
function selectedVariant(p){const list=variantList(p);return list.find(x=>x[0]===chosenStorage[p.id])||list[0]||null;}
function specsFor(p){
 const base=Object.assign({},verifiedSpecs[p.id]||{});
 for(const part of p.spec.split(' • ')){
   const key=/display|oled|amoled|ltpo/i.test(part)?'Display':/snapdragon|dimensity|kirin|bionic|A19|A18/i.test(part)?'Processor':/camera|MP/i.test(part)?'Camera':/battery|mAh/i.test(part)?'Battery':/charging|[0-9]+W/i.test(part)?'Charging':/foldable/i.test(part)?'Form factor':'Highlights';
   if(!base[key])base[key]=part;
 }
 const v=selectedVariant(p);if(v)base['Storage / RAM']=v[0];
 return Object.entries(base);
}
function setDetailVariant(id,value){chosenStorage[id]=value;detail(id);}

const shades={Huawei:'#d1a1a0',Samsung:'#829cdb',OPPO:'#a4c5b3',vivo:'#8aacee',Xiaomi:'#f0b381',Apple:'#c2c8d3'};
let products=Object.entries(entries).flatMap(([brand,items])=>items.map((x,i)=>({id:brand+'-'+i,brand,name:x[0],desc:x[1],spec:x[2],tag:x[3],price:null})));
function readCart(){
 try{
  const value=JSON.parse(localStorage.getItem('doneDealCart')||'{}');
  if(value&&typeof value==='object'&&!Array.isArray(value))return value;
 }catch{}
 return {};
}
let filter='All',cart=readCart();
const money=p=>p==null?'PH SRP pending verification':'₱'+p.toLocaleString('en-PH');
function render() {
  const normalize = text => text.toLowerCase().replace(/[^a-z0-9]/g, '');
  const terms = document.getElementById('search').value.trim().split(/\s+/)
    .map(normalize).filter(Boolean);
  const sort = document.getElementById('sort').value;
  const data = products.filter(product => {
    if (filter !== 'All' && product.brand !== filter) return false;
    if (!terms.length) return true;
    const variants = variantList(product).map(variant => variant[0]).join(' ');
    const searchable = normalize(
      product.brand + ' ' + product.name + ' ' + product.desc + ' ' + product.spec + ' ' + variants
    );
    return terms.every(term => searchable.includes(term));
  });
  if (sort === 'az') data.sort((a,b) => a.name.localeCompare(b.name));
  if (sort === 'brand') data.sort((a,b) => a.brand.localeCompare(b.brand));
  document.getElementById('resultCount').textContent = data.length + ' products';
  document.getElementById('catalog').innerHTML = data.map(p => {
    const inStock = variantList(p).some(variant => liveStock[cartKey(p.id, variant[0])] > 0);
    return `
    <article class="product" data-dd-product="${p.id}">
      <div class="visual" style="--shade:${shades[p.brand]}">
        <span class="tag">${p.tag}</span>
        ${productImages[p.id]
          ? `<img src="${productImages[p.id]}" alt="${p.brand} ${p.name}" loading="lazy" style="width:100%;height:100%;object-fit:contain;position:relative;z-index:1">`
          : `<div class="mini"></div>`}
      </div>
      <button type="button" class="dd-heart" data-dd-wish="${p.id}" aria-label="Save ${p.name} to wishlist" aria-pressed="false">♡</button>
      <div class="pbody">
        <div class="brand">${p.brand}</div>
        <h3>${p.name}</h3>
        <div class="desc">${p.desc}</div>
        <div class="spec">${p.spec}</div>
        <div class="price">${money(productPrice(p))}<small>Published PH SRP where verified • confirm availability</small></div>
        <div class="actions">
          <button class="outline" onclick="detail('${p.id}')">View Details</button>
          <button class="primary" onclick="add('${p.id}')" ${inStock?'':'disabled'}>${inStock?'Add to Cart':'OUT OF STOCK'}</button>
        </div>
      </div>
    </article>
  `;
  }).join('') || '<div class="empty">No phones found. Try another search.</div>';
  window.DDExtras?.refresh();
}
function renderBrands(){document.getElementById('brands').innerHTML=['All',...new Set(products.map(p=>p.brand))].map(b=>`<button class="chip ${filter===b?'active':''}" onclick="filter='${b}';renderBrands();render()">${b==='All'?'All Brands':b}</button>`).join('')}
function save(){try{localStorage.setItem('doneDealCart',JSON.stringify(cart))}catch{}document.getElementById('cartCount').textContent='('+Object.values(cart).reduce((a,b)=>a+Number(b||0),0)+')'}
function cartKey(id,storage){return storage?id+'::'+storage:id;}
function cartEntry(key){const [id,storage]=key.split('::');const p=products.find(x=>x.id===id);if(!p)return null;const v=variantList(p).find(x=>x[0]===storage);return {p,storage:storage||null,price:v?v[1]:null};}
let pendingCartId=null,pendingCartStorage=null,pendingCartQty=1;
let shopperAccessRequest;
function requireVipShopping(){
 if(shopperAccessRequest)return shopperAccessRequest;
 shopperAccessRequest=(async()=>{
  try{
   const response=await fetch('/api/vip/session',{cache:'no-store',credentials:'same-origin'});
   if(response.ok&&(await response.json()).vip_linked===true)return true;
  }catch{}
  location.assign('/account?next='+encodeURIComponent(location.pathname+location.search+location.hash));
  return false;
 })().finally(()=>{shopperAccessRequest=null});
 return shopperAccessRequest;
}
function add(id){openVariantPicker(id);}
async function openVariantPicker(id){
 if(!await requireVipShopping())return;
 const p=products.find(x=>x.id===id);if(!p)return;
 pendingCartId=id;pendingCartQty=1;pendingCartStorage=null;
 const variants=variantList(p);
 closeOverlay();
 document.getElementById('variantTitle').textContent=p.brand+' '+p.name;
 const choices=document.getElementById('variantChoices');
 choices.innerHTML=variants.length?variants.map(([storage,price])=>{
   const available=(liveStock[cartKey(p.id,storage)]||0)>0;
   return `<button type="button" class="variantOption" data-storage="${storage}" onclick="chooseCartVariant(this)" ${available?'':'disabled'}><strong>${storage}</strong><span>${available?money(price):'OUT OF STOCK'}</span></button>`;
 }).join(''):'<div class="variantUnavailable">OUT OF STOCK</div>';
 document.getElementById('variantLabel').textContent='Select storage / color';
 document.getElementById('variantQty').textContent='1';
 document.getElementById('variantPrice').textContent='Choose an available storage option';
 const confirm=document.getElementById('confirmVariant');
 confirm.disabled=true;
 confirm.textContent=variants.length?'Select storage to continue':'OUT OF STOCK';
 document.getElementById('variantOverlay').classList.add('open');
 const preferred=Array.from(choices.querySelectorAll('button[data-storage]')).find(el=>!el.disabled&&el.dataset.storage===chosenStorage[id]);
 if(preferred)chooseCartVariant(preferred);
}

function chooseCartVariant(button){
 pendingCartStorage=button.dataset.storage;
 document.querySelectorAll('#variantChoices .variantOption').forEach(el=>el.classList.toggle('selected',el===button));
 const p=products.find(x=>x.id===pendingCartId);
 const v=variantList(p).find(x=>x[0]===pendingCartStorage);
 document.getElementById('variantPrice').textContent=v?money(v[1])+' · Published PH SRP':'Price on request';
 const remaining=Math.max(0,(liveStock[cartKey(p.id,pendingCartStorage)]||0)-(Number(cart[cartKey(p.id,pendingCartStorage)])||0));
 pendingCartQty=1;document.getElementById('variantQty').textContent='1';
 document.getElementById('confirmVariant').disabled=remaining<1;
 document.getElementById('confirmVariant').textContent=remaining<1?'MAX AVAILABILITY REACHED':'Confirm Add to Cart';
}
function adjustVariantQty(delta){
 const key=cartKey(pendingCartId,pendingCartStorage);
 const remaining=Math.max(0,(liveStock[key]||0)-(Number(cart[key])||0));
 pendingCartQty=Math.max(1,Math.min(remaining,pendingCartQty+delta));
 document.getElementById('variantQty').textContent=pendingCartQty;
}
let ddConfirmBusy=false;
function confirmCartVariant(){
 if(ddConfirmBusy)return;
 const p=products.find(x=>x.id===pendingCartId);if(!p)return;
 if(variantList(p).length&&!pendingCartStorage)return;
 ddConfirmBusy=true;
 const key=cartKey(p.id,pendingCartStorage);
 const qty=pendingCartQty;
 const label=p.brand+' '+p.name+(pendingCartStorage?' · '+pendingCartStorage:'');
 if(!catalogStockLoaded||!pendingCartStorage||qty<1||qty+(Number(cart[key])||0)>(liveStock[key]||0)){
   ddConfirmBusy=false;
   alert('OUT OF STOCK or maximum availability reached. Please refresh and try again.');
   return;
 }
 try {
   // Cart persistence and cart counter are the only required updates here.
   // Full catalog render is unnecessary and may fail on this page.
   cart[key]=(Number(cart[key])||0)+qty;
   if(pendingCartStorage)chosenStorage[p.id]=pendingCartStorage;
   try { localStorage.setItem('doneDealCart',JSON.stringify(cart)); }
   catch(storageError){ console.warn('Cart storage unavailable:',storageError); }
   const counter=document.getElementById('cartCount');
   if(counter){
     counter.textContent='('+Object.values(cart).reduce((a,b)=>a+Number(b||0),0)+')';
     counter.classList.remove('dd-cart-bounce');
     void counter.offsetWidth;
     counter.classList.add('dd-cart-bounce');
   }
   const overlay=document.getElementById('variantOverlay');
   if(overlay)overlay.classList.remove('open');
   // Animation must never prevent a successful cart addition.
   window.DDSound?.play('cart');
   try { showCartCelebration(label,qty); }
   catch(animationError){
     console.error('Cart celebration error:',animationError);
     alert('Added to cart: '+label);
   }
 } catch(error){
   window.DDSound?.play('error');
   console.error('Done Deal cart error:',error);
   alert('Could not add this gadget to cart. Please try again.');
 } finally {
   ddConfirmBusy=false;
 }
}

function showCartCelebration(label,qty){
 let overlay=document.getElementById('ddCelebrationFinal');
 if(!overlay){
   overlay=document.createElement('div');
   overlay.id='ddCelebrationFinal';
   overlay.setAttribute('role','dialog');
   overlay.setAttribute('aria-modal','true');
   overlay.setAttribute('aria-label','Added to cart');
   overlay.innerHTML=`<div class="dd-final-card">
     <div class="dd-final-glow" aria-hidden="true"></div>
     <div class="dd-final-confetti" aria-hidden="true"></div>
     <div class="dd-final-icon" aria-hidden="true"><svg viewBox="0 0 160 132" width="160" height="132"><defs><linearGradient id="ddPhoneMetal" x2="1" y2="1"><stop stop-color="#f7d9e8"/><stop offset=".5" stop-color="#9e718b"/><stop offset="1" stop-color="#51384c"/></linearGradient><linearGradient id="ddPhoneScreen" x2="1" y2="1"><stop stop-color="#554253"/><stop offset="1" stop-color="#18151e"/></linearGradient></defs><ellipse cx="83" cy="119" rx="55" ry="7" fill="#000" opacity=".18"/><g class="dd-phone-drop"><rect x="65" y="8" width="38" height="70" rx="8" fill="url(#ddPhoneMetal)" stroke="#f2c9dc"/><rect x="69" y="12" width="30" height="62" rx="5" fill="url(#ddPhoneScreen)"/><path d="M73 60L95 19" stroke="#fff" opacity=".13" stroke-width="5"/><rect x="78" y="15" width="12" height="3" rx="1.5" fill="#17131a"/></g><path d="M17 48h18l15 49h69l15-43H39" fill="none" stroke="#c99ab5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 56h90l-13 40H53z" fill="url(#ddPhoneMetal)" opacity=".65"/><path d="M60 64l7 24m17-24v24m24-24l-6 24M48 76h78" stroke="#f5d5e5" stroke-width="2" opacity=".75"/><circle cx="62" cy="110" r="7" fill="#b88aa5" stroke="#f5d5e5" stroke-width="2"/><circle cx="113" cy="110" r="7" fill="#b88aa5" stroke="#f5d5e5" stroke-width="2"/></svg></div>
     <h2>Added to cart</h2>
     <div class="dd-final-product"></div>
     <p>Your gadget is ready in your shopping cart.</p>
     <button type="button" class="dd-final-close">Continue Shopping</button>
   </div>`;
   const style=document.createElement('style');
   style.id='dd-final-cart-style';
   style.textContent=`
    #ddCelebrationFinal{position:fixed!important;inset:0!important;z-index:2147483647!important;display:none!important;align-items:center!important;justify-content:center!important;padding:18px!important;background:rgba(10,9,14,.68)!important;backdrop-filter:blur(8px)!important}
    #ddCelebrationFinal.dd-final-visible{display:flex!important}
    #ddCelebrationFinal .dd-final-card{position:relative;isolation:isolate;overflow:hidden;box-sizing:border-box;width:min(100%,420px);max-height:90vh;overflow-y:auto;padding:28px 24px 24px;text-align:center;background:linear-gradient(145deg,#403540,#24212a 42%,#1a181f);border:1px solid #8b6b80;border-radius:26px;box-shadow:inset 0 1px 0 #ffffff35,0 24px 70px #0007;color:#fff}
    #ddCelebrationFinal.dd-final-visible .dd-final-card{animation:ddCartEnter .32s ease-out both}
    #ddCelebrationFinal .dd-final-icon{position:relative;margin:0 auto 12px;width:160px;height:132px}
    #ddCelebrationFinal .dd-final-icon svg{display:block;width:100%;height:100%}
    #ddCelebrationFinal.dd-final-visible .dd-phone-drop{animation:ddPhoneDrop .75s cubic-bezier(.2,.7,.3,1) both;transform-box:fill-box;transform-origin:center}
    #ddCelebrationFinal h2{position:relative;margin:0 0 12px;font:800 clamp(24px,6vw,32px)/1.2 Manrope,system-ui,sans-serif;color:inherit}
    #ddCelebrationFinal .dd-final-product{position:relative;font-size:15px;line-height:1.55;font-weight:700;color:#f0c6dc;overflow-wrap:anywhere}
    #ddCelebrationFinal p{position:relative;color:#d5cdd7;font-size:13px;line-height:1.5;margin:12px 0}
    #ddCelebrationFinal .dd-final-close{position:relative;display:block;width:100%;min-height:46px;padding:12px;margin-top:20px;border:1px solid #d98bac;border-radius:13px;background:linear-gradient(165deg,#d88bad,#ad477a 55%,#8c305f);box-shadow:inset 0 1px 0 #ffffff55;color:#fff;font-size:15px;font-weight:800;cursor:pointer}
    #ddCelebrationFinal .dd-final-glow{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 12%,#b76b9520,transparent 60%);pointer-events:none}
    #ddCelebrationFinal .dd-final-confetti{display:none}
    html[data-dd-store-theme=light] #ddCelebrationFinal .dd-final-card{background:linear-gradient(145deg,#fff,#f5edf3 65%,#e9dce6);border-color:#c8a6ba;color:#29212a;box-shadow:inset 0 1px 0 white,0 24px 70px #0003}
    html[data-dd-store-theme=light] #ddCelebrationFinal .dd-final-product{color:#84385f}
    html[data-dd-store-theme=light] #ddCelebrationFinal p{color:#625260}
    @keyframes ddCartEnter{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}
    @keyframes ddPhoneDrop{0%{opacity:0;transform:translateY(-25px) rotate(-12deg)}35%{opacity:1}100%{opacity:1;transform:translateY(18px) rotate(0)}}
    @media(prefers-reduced-motion:reduce){#ddCelebrationFinal.dd-final-visible .dd-final-card,#ddCelebrationFinal.dd-final-visible .dd-phone-drop{animation:none!important}#ddCelebrationFinal .dd-phone-drop{transform:translateY(18px)}}
   `;
   document.head.appendChild(style);
   document.body.appendChild(overlay);
   overlay.querySelector('.dd-final-close').addEventListener('click',()=>overlay.classList.remove('dd-final-visible'));
   overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.classList.remove('dd-final-visible')});
 }
 overlay.querySelector('.dd-final-product').textContent=label+' · Qty '+qty;
 overlay.classList.remove('dd-final-visible');
 void overlay.offsetWidth;
 overlay.classList.add('dd-final-visible');
 clearTimeout(window.ddFinalCelebrationTimer);
 window.ddFinalCelebrationTimer=setTimeout(()=>overlay.classList.remove('dd-final-visible'),4800);
}

function launchAddToCartAnimation(button){
 const bounds=button.getBoundingClientRect();
 const ripple=document.createElement('span');
 ripple.className='dd-click-ripple';
 ripple.style.left='50%';ripple.style.top='50%';
 button.appendChild(ripple);
 setTimeout(()=>ripple.remove(),650);
 const target=document.querySelector('#cartCount')?.closest('button')||document.querySelector('[onclick="openCart()"]');
 if(!target||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const end=target.getBoundingClientRect();
 const dot=document.createElement('span');
 dot.className='dd-fly-to-cart';dot.textContent='✓';
 dot.style.left=(bounds.left+bounds.width/2)+'px';
 dot.style.top=(bounds.top+bounds.height/2)+'px';
 document.body.appendChild(dot);
 requestAnimationFrame(()=>{
  dot.style.transform=`translate(${end.left+end.width/2-(bounds.left+bounds.width/2)}px,${end.top+end.height/2-(bounds.top+bounds.height/2)}px) scale(.4)`;
  dot.style.opacity='0';
 });
 setTimeout(()=>dot.remove(),780);
}
function showCartSuccess(label,qty){const badge=document.getElementById('cartCount');if(badge){badge.classList.remove('dd-count-pulse');void badge.offsetWidth;badge.classList.add('dd-count-pulse');setTimeout(()=>badge.classList.remove('dd-count-pulse'),450)}
 let toast=document.getElementById('ddCartToast');
 if(!toast){
   toast=document.createElement('div');toast.id='ddCartToast';toast.className='dd-cart-toast';toast.style.cssText='position:fixed!important;top:24px!important;left:50%!important;right:auto!important;bottom:auto!important;z-index:2147483647!important;min-width:min(390px,calc(100vw - 32px))!important;box-shadow:0 20px 80px #000b!important;';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');
   document.body.appendChild(toast);
 }
 toast.replaceChildren();
 const tick=document.createElement('span');tick.className='dd-toast-check';tick.textContent='✓';
 const body=document.createElement('div');
 const title=document.createElement('strong');title.textContent='Successfully added to cart';
 const detail=document.createElement('small');detail.textContent=label+' · Qty '+qty;
 body.append(title,detail);
 const view=document.createElement('button');view.type='button';view.textContent='View cart';view.addEventListener('click',()=>{toast.classList.remove('dd-show');toast.style.opacity='0';toast.style.pointerEvents='none';openCart()});
 toast.append(tick,body,view);
 toast.classList.remove('dd-show');void toast.offsetWidth;toast.classList.add('dd-show');toast.style.opacity='1';toast.style.pointerEvents='auto';
 clearTimeout(window.ddToastTimeout);
 window.ddToastTimeout=setTimeout(()=>{toast.classList.remove('dd-show');toast.style.opacity='0';toast.style.pointerEvents='none';},3000);
}

function changeQty(key,d){cart[key]=(cart[key]||0)+d;if(cart[key]<=0)delete cart[key];save();openCart();}
function setCartRoute(open){
 const url=new URL(location.href);
 if(open)url.searchParams.set('cart','1');
 else url.searchParams.delete('cart');
 if(url.href!==location.href)history.replaceState(history.state,'',url);
}
function closeOverlay(){
 document.querySelectorAll('.overlay').forEach(e=>e.classList.remove('open'));
 setCartRoute(false);
}
async function openCart(){
 if(!await requireVipShopping())return;
 closeOverlay();const overlay=document.getElementById('cartOverlay');overlay.classList.add('open');setCartRoute(true);
 const drawer=overlay.querySelector('.drawer');drawer.classList.add('dd-premium-cart');
 const keys=Object.keys(cart).filter(k=>cartEntry(k));let total=0,hasUnknown=false;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 drawer.querySelector('h2').textContent='Your cart';
 let intro=drawer.querySelector('.dd-cart-intro');if(!intro){intro=document.createElement('div');intro.className='dd-cart-intro';drawer.querySelector('h2').after(intro)}
 intro.replaceChildren();const count=document.createElement('span');count.textContent=Object.values(cart).reduce((n,q)=>n+Number(q||0),0)+' items';const back=document.createElement('button');back.type='button';back.textContent='Continue shopping';back.onclick=closeOverlay;intro.append(count,back);
 const items=document.getElementById('cartItems');items.replaceChildren();
 drawer.classList.toggle('dd-cart-is-empty',!keys.length);
 for(const key of keys){const e=cartEntry(key);if(e.price==null)hasUnknown=true;else total+=e.price*cart[key];
  const row=document.createElement('div');row.className='cartitem dd-cart-product';
  row.innerHTML='<div class="dd-cart-photo"></div><div class="dd-cart-details"><strong>'+esc(e.p.brand+' '+e.p.name)+'</strong><div class="dd-cart-storage">'+esc(e.storage||'Storage to confirm')+'</div><b class="dd-cart-price">'+esc(money(e.price))+'</b><div class="dd-cart-actions"><div class="dd-cart-stepper"></div></div></div>';
  const photo=row.querySelector('.dd-cart-photo');const src=productImages[e.p.id];
  if(src){const img=document.createElement('img');img.src=src;img.alt=e.p.brand+' '+e.p.name;img.onerror=()=>{photo.textContent='Photo unavailable'};photo.append(img)}else photo.textContent='Photo unavailable';
  const stepper=row.querySelector('.dd-cart-stepper');for(const [text,delta,label] of [['−',-1,'Decrease quantity'],['+',1,'Increase quantity']]){const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',label+' for '+e.p.name);b.onclick=()=>changeQty(key,delta);if(delta===1){const q=document.createElement('span');q.textContent=cart[key];q.setAttribute('aria-label','Quantity');stepper.append(q)}stepper.append(b)}
  const remove=document.createElement('button');remove.type='button';remove.className='dd-cart-remove';remove.setAttribute('aria-label','Remove '+e.p.name);remove.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>';remove.onclick=()=>{delete cart[key];save();openCart()};row.querySelector('.dd-cart-actions').append(remove);items.append(row);
 }
 if(!keys.length){
  const empty=document.createElement('section');
  empty.className='dd-cart-empty';
  empty.innerHTML='<span class="dd-cart-empty-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 9h16l1 12H3L4 9Zm4 0V6a4 4 0 0 1 8 0v3" stroke-linejoin="round"/></svg></span><h3>Your cart is empty</h3><p>Find your next favorite gadget.</p><a href="/shop.html">Browse gadgets</a>';
  items.append(empty);
 }
 const summary=document.getElementById('cartTotal');summary.className='dd-cart-summary';summary.innerHTML=keys.length?'<h3>Order summary</h3><div><span>Subtotal</span><span>'+esc(money(total))+'</span></div><div><span>Shipping</span><span>Confirmed at checkout</span></div><div class="dd-cart-total"><strong>'+(hasUnknown?'Known product total':'Product total')+'</strong><strong>'+esc(money(total))+'</strong></div>'+(hasUnknown?'<p>Some items require a quote. Final prices are confirmed at checkout.</p>':''):'';summary.hidden=!keys.length;
 const checkout=drawer.querySelector('[onclick="openCheckout()"]');checkout.textContent='Continue to checkout →';checkout.disabled=!keys.length;checkout.hidden=!keys.length;
 let note=drawer.querySelector('.dd-cart-privacy');if(!note){note=document.createElement('p');note.className='dd-cart-privacy';note.textContent='Your details stay private';checkout.after(note)}note.hidden=!keys.length;
}

function detail(id){
 window.DDExtras?.view(id);
 const p=products.find(x=>x.id===id);if(!p)return;
 closeOverlay();const variants=variantList(p);const selected=selectedVariant(p);
 const specRows=specsFor(p).map(([k,v])=>`<tr><th>${k}</th><td>${v}</td></tr>`).join('');
 const picker=variants.length?`<label class="storageLabel">Choose storage variant<select class="storageSelect" onchange="setDetailVariant('${p.id}',this.value)">${variants.map(([v,price])=>`<option value="${v}" ${selected&&selected[0]===v?'selected':''}>${v} — ₱${price.toLocaleString('en-PH')}</option>`).join('')}</select></label>`:'';
 const colorOptions=variants.filter(([v])=>ddColorMeta[cartKey(p.id,v)]);
 const swatches=colorOptions.length?`<div style="margin:16px 0"><strong>Choose color & storage</strong><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${colorOptions.map(([v])=>{const m=ddColorMeta[cartKey(p.id,v)];return `<button type="button" class="outline" data-dd-variant="${v.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')}" onclick="setDetailVariant('${p.id}',this.dataset.ddVariant)" aria-pressed="${selected?.[0]===v}" style="padding:8px;border:1px solid ${selected?.[0]===v?'#ed4b8a':'#777'}"><span style="display:inline-block;width:20px;height:20px;border-radius:50%;background:${m.hex};border:1px solid #999;vertical-align:middle"></span> ${m.name} · ${m.storage}${liveStock[cartKey(p.id,v)]>0?'':' · Sold out'}</button>`}).join('')}</div></div>`:'';
 const detailImage=selected&&ddColorMeta[cartKey(p.id,selected[0])]?.image||productImages[p.id];
 const price=selected?'₱'+selected[1].toLocaleString('en-PH'):'PH SRP not confirmed';
 document.getElementById('detailBody').innerHTML=`<div class="brand">${p.brand} / ${p.tag}</div><h2 style="font-size:30px;margin:8px 0 15px">${p.name}</h2><div class="visual" style="--shade:${shades[p.brand]};height:200px;border-radius:12px">${detailImage ? `<img src="${detailImage}" alt="${p.brand} ${p.name}" style="width:100%;height:100%;object-fit:contain;position:relative;z-index:1">` : `<div class="mini"></div>`}</div><p style="color:#eee">${p.desc}</p><h3>Full product specifications</h3><table class="specTable"><tbody>${specRows}</tbody></table>${swatches}${picker}<div class="detailPrice">${price}</div><div class="dd-cashback-preview" data-cashback-cents="${selected&&liveStock[cartKey(p.id,selected[0])]>0?Math.round(selected[1]*100):0}" hidden></div><div class="detailPriceNote">${selected?`Published Philippine SRP for ${selected[0]} · <a href="${phSources[p.brand]}" target="_blank" rel="noopener">Source</a>`:'A reliable published Philippine SRP for this exact variant was not established. Request a quotation before checkout.'}</div><button class="btn" style="margin-top:18px;width:100%" onclick="add('${p.id}')">Add to Cart</button>`;
 window.DDCashback?.refresh();document.getElementById('detailOverlay').classList.add('open');
}
function openCheckout(){
 if(!Object.keys(cart).some(key=>cartEntry(key)))return;
 window.location.href='/checkout.html';
}
function restoreCartRoute(){
 if(new URLSearchParams(location.search).get('cart')==='1'){
  cart=readCart();
  openCart();
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restoreCartRoute,{once:true});
else restoreCartRoute();
window.addEventListener('pageshow',event=>{if(event.persisted)restoreCartRoute()});
document.getElementById('checkoutForm')?.addEventListener('submit',e=>{
 e.preventDefault();const d=new FormData(e.target);
 const lines=['DONE DEAL — ORDER REQUEST','Name: '+d.get('name'),'Email: '+d.get('email'),'Phone: '+d.get('phone'),'Delivery address: '+d.get('address'),'','Requested items:'];
 for(const key of Object.keys(cart)){const item=cartEntry(key);if(item)lines.push(cart[key]+' x '+item.p.brand+' '+item.p.name+' ('+(item.storage||'storage to confirm')+') — '+money(item.price));}
 lines.push('','Final price, stock and delivery fees are subject to seller confirmation.');
 const request=lines.join('\n');window.doneDealOrderRequest=request;
 document.getElementById('checkoutForm').style.display='none';
 const area=document.getElementById('orderConfirmation');area.replaceChildren();
 const heading=document.createElement('h3');heading.textContent='Your order request is ready';area.append(heading);
 const explanation=document.createElement('p');explanation.textContent='Copy these details and send them to Done Deal through your preferred contact channel. This does not automatically submit an order or take payment.';area.append(explanation);
 const output=document.createElement('textarea');output.readOnly=true;output.value=request;output.style.cssText='width:100%;min-height:220px;padding:12px;background:#32323b;color:white;border:1px solid #555;border-radius:10px';area.append(output);
 const actions=document.createElement('div');actions.className='orderRequestActions';
 const copy=document.createElement('button');copy.textContent='Copy Order Request';copy.onclick=async()=>{try{await navigator.clipboard.writeText(request);copy.textContent='Copied!'}catch{output.select();document.execCommand('copy');copy.textContent='Copied!'}};
 const email=document.createElement('button');email.textContent='Open Email App';email.onclick=()=>{location.href='mailto:?subject='+encodeURIComponent('Done Deal Order Request')+'&body='+encodeURIComponent(request)};
 actions.append(copy,email);area.append(actions);
});
let searchRender;
document.getElementById('search').addEventListener('input',()=>{
 clearTimeout(searchRender);
 searchRender=setTimeout(()=>render(),90);
});
document.getElementById('sort').addEventListener('change',()=>{
 clearTimeout(searchRender);
 render();
});
loadLiveVariants().finally(() => {
  renderBrands();
  render();
  if (catalogStockLoaded && document.getElementById('cartOverlay')?.classList.contains('open')) {
    openCart();
  }
  save();
});


// Online checkout uses server-authoritative prices; browser SRP and demo prices never set payment amounts.
document.querySelectorAll('button[onclick="openCheckout()"]').forEach(b=>b.textContent='Secure Checkout');

// Microinteractions for product selection and add-to-cart confirmation.
(function(){
 const css=`
 .dd-cart-toast{position:fixed;left:50%;right:auto;top:24px;bottom:auto;z-index:100002;display:flex;align-items:center;gap:13px;max-width:min(450px,calc(100vw - 32px));padding:15px 17px;background:#24242c;color:#fff;border:1px solid #ed4b8a;border-radius:16px;box-shadow:0 20px 55px #0009;opacity:0;transform:translate(-50%,22px) scale(.96);pointer-events:none;transition:opacity .25s ease,transform .3s cubic-bezier(.2,.8,.2,1)}
 .dd-cart-toast.dd-show{opacity:1;transform:translate(-50%,0) scale(1);pointer-events:auto}
 .dd-toast-check{display:grid;place-items:center;flex:0 0 33px;height:33px;border-radius:50%;background:#e33d7d;font-weight:800}
 .dd-cart-toast strong{display:block;font-size:13px}.dd-cart-toast small{display:block;color:#c7c3ce;margin-top:4px;font-size:11px}
 .dd-cart-toast button{margin-left:auto;border:1px solid #f26da0;border-radius:9px;background:#e33d7d;color:white;padding:9px 12px;white-space:nowrap;cursor:pointer;font-size:12px;font-weight:700}
 #confirmVariant{position:relative;overflow:hidden;isolation:isolate}
 .dd-click-ripple{position:absolute;z-index:2;width:28px;height:28px;border-radius:50%;background:#fff8;pointer-events:none;transform:translate(-50%,-50%) scale(0);animation:ddRipple .6s ease-out forwards}
 @keyframes ddRipple{to{transform:translate(-50%,-50%) scale(30);opacity:0}}
 #confirmVariant.dd-success-pop{animation:ddSuccessPop .4s cubic-bezier(.2,.9,.3,1.2)}
 @keyframes ddSuccessPop{0%{transform:scale(1)}45%{transform:scale(.96)}80%{transform:scale(1.035)}100%{transform:scale(1)}}
 .dd-fly-to-cart{position:fixed;z-index:100000;pointer-events:none;display:grid;place-items:center;width:34px;height:34px;margin:-17px;background:#e33d7d;border:2px solid #fff;color:white;border-radius:50%;font-size:18px;font-weight:800;box-shadow:0 0 22px #e33d7d88;transition:transform .75s cubic-bezier(.2,.75,.25,1),opacity .75s ease}
 #confirmVariant.dd-added{background:#23835e!important;color:white!important;opacity:1!important;cursor:default}
 .dd-cart-bounce{display:inline-block;animation:ddCartPop .5s cubic-bezier(.2,.8,.2,1)}
 @keyframes ddCartPop{0%{transform:scale(1)}40%{transform:scale(1.38);color:#ff78ae}100%{transform:scale(1)}}
 button,.product,.dd-brand-tile,.chip,.variantOption,a{transition:transform .18s ease,background-color .2s ease,border-color .2s ease,box-shadow .2s ease,opacity .2s ease}
 button:not(:disabled):active,.chip:active,.variantOption:active{transform:scale(.96)}
 .product:hover{transform:translateY(-3px)}
 .variantOption:hover{border-color:#e33d7d;transform:translateY(-2px)}
 @media(hover:hover){.primary:hover,.btn:hover,#confirmVariant:not(:disabled):hover{filter:brightness(1.08);box-shadow:0 8px 24px #e33d7d33}}
 @media(max-width:540px){.dd-cart-toast{top:16px;max-width:calc(100vw - 32px)}}
 @media(prefers-reduced-motion:reduce){.dd-cart-toast,button,.product,.dd-brand-tile,.chip,.variantOption,a,.dd-click-ripple,.dd-fly-to-cart{transition:none!important;animation:none!important}}
 `;
 const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);
})();


(function(){
 if(window.__ddMotionInstalled)return;
 window.__ddMotionInstalled=true;
 const st=document.createElement('style');st.id='dd-motion-style';st.textContent='\n/* Done Deal motion system */\n@keyframes ddEnter{from{opacity:0;transform:translateY(13px)}to{opacity:1;transform:translateY(0)}}\n@keyframes ddOverlayEnter{from{opacity:0}to{opacity:1}}\n@keyframes ddModalEnter{from{opacity:0;transform:translate(-50%,calc(-50% + 15px)) scale(.975)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}\n@keyframes ddDrawerEnter{from{transform:translateX(24px);opacity:.55}to{transform:translateX(0);opacity:1}}\n@keyframes ddCartPulse{0%,100%{transform:scale(1)}45%{transform:scale(1.13)}}\nbody.dd-motion-ready main,body.dd-motion-ready .wrap{animation:ddEnter .38s cubic-bezier(.2,.7,.25,1) both}\nbody.dd-leaving main,body.dd-leaving .wrap{opacity:0;transform:translateY(-7px);transition:opacity .2s ease,transform .2s ease}\na,button,.btn,.chip,.brandTile,.dd-brand-tile,.product,.variantOption{transition:transform .2s ease,box-shadow .22s ease,background-color .2s ease,border-color .2s ease,filter .2s ease}\nbutton:not(:disabled):active,.btn:not(:disabled):active,.chip:active,.variantOption:active{transform:scale(.965)}\n.product:hover,.dd-brand-tile:hover{transform:translateY(-5px);box-shadow:0 15px 35px #0005,0 0 0 1px #ec438366}\n.product:hover .visual img,.dd-brand-tile:hover img{transform:scale(1.035);transition:transform .35s ease}\n.overlay.open{animation:ddOverlayEnter .22s ease both}\n.overlay.open .modal{animation:ddModalEnter .27s cubic-bezier(.2,.7,.2,1) both}\n.overlay.open .drawer{animation:ddDrawerEnter .3s cubic-bezier(.2,.7,.2,1) both}\n#cartCount.dd-count-pulse{animation:ddCartPulse .42s ease}\n:focus-visible{outline:2px solid #ff7eae;outline-offset:3px}\n@media(prefers-reduced-motion:reduce){body.dd-motion-ready main,body.dd-motion-ready .wrap,.overlay.open,.overlay.open .modal,.overlay.open .drawer,#cartCount.dd-count-pulse{animation:none!important}body.dd-leaving main,body.dd-leaving .wrap{opacity:1;transform:none}a,button,.btn,.chip,.brandTile,.dd-brand-tile,.product,.variantOption{transition:none!important;transform:none!important}}\n';document.head.append(st);
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduce)requestAnimationFrame(()=>document.body.classList.add('dd-motion-ready'));
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[href]');
  if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||link.target&&link.target!=='_self'||link.hasAttribute('download'))return;
  const u=new URL(link.href,location.href);
  if(u.origin!==location.origin||!u.pathname.endsWith('.html')||u.pathname===location.pathname&&u.search===location.search)return;
  if(reduce)return;
  e.preventDefault();
  document.body.classList.add('dd-leaving');
  setTimeout(()=>location.assign(u.href),210);
 },false);
})();


/* Popup positioning safeguard: center remains fixed during transitions */
(function(){const style=document.createElement('style');style.textContent=`
#variantOverlay.open .variantModal,#detailOverlay.open .modal,#checkoutOverlay.open .modal{left:50%;top:50%;animation:ddModalEnter .28s cubic-bezier(.2,.7,.2,1) both}
#ddCartToast{z-index:100002!important}
@media(prefers-reduced-motion:reduce){#variantOverlay.open .variantModal,#detailOverlay.open .modal,#checkoutOverlay.open .modal{animation:none!important;transform:translate(-50%,-50%)!important}}
`;document.head.appendChild(style)})();
(function(){const style=document.createElement("style");style.id="dd-cart-celebration-css";style.textContent="\n/* Done Deal full-screen add-to-cart celebration */\n#ddCelebration{position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;padding:22px;background:rgba(9,8,14,.82);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .25s ease,visibility .25s ease}\n#ddCelebration.dd-celebrate-show{opacity:1;visibility:visible;pointer-events:auto}\n.dd-celebrate-card{position:relative;width:min(440px,100%);padding:45px 24px 36px;text-align:center;overflow:hidden;border:1px solid #79314f;border-radius:28px;background:radial-gradient(ellipse at 50% 12%,#59213f 0%,#28202d 55%,#17161d 100%);box-shadow:0 28px 100px #000b;color:#fff;transform:translateY(35px) scale(.75)}\n.dd-celebrate-show .dd-celebrate-card{animation:ddCardBounce .85s cubic-bezier(.2,.85,.25,1.1) both}\n.dd-bag{position:relative;z-index:1;filter:drop-shadow(0 16px 18px #f62b8766)}\n.dd-celebrate-show .dd-bag{animation:ddBagBounce 1.25s ease-in-out .05s both}\n.dd-celebrate-title{position:relative;z-index:1;margin-top:10px;font:900 clamp(26px,7vw,36px)/1.15 Manrope,Arial,sans-serif;letter-spacing:-1px;color:#fff;text-shadow:0 3px 18px #ff277b77}\n.dd-celebrate-detail{position:relative;z-index:1;margin:16px auto 8px;font:700 14px/1.5 'DM Sans',Arial,sans-serif;color:#ff9ac4;overflow-wrap:anywhere}\n.dd-celebrate-sub{position:relative;z-index:1;color:#c8bdc8;font:500 12px/1.5 'DM Sans',Arial,sans-serif}\n.dd-celebrate-progress{height:4px;width:75%;margin:28px auto 0;border-radius:9px;background:#4a3948;overflow:hidden}\n.dd-celebrate-progress:after{content:'';display:block;width:100%;height:100%;background:linear-gradient(90deg,#ed1680,#ff88b9);transform-origin:left}\n.dd-celebrate-show .dd-celebrate-progress:after{animation:ddCelebrationProgress 2.2s linear both}\n.dd-confetti{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(circle,#ff6ba9 2px,transparent 3px),radial-gradient(circle,#ffd0e3 2px,transparent 3px),radial-gradient(circle,#e92c83 3px,transparent 4px);background-size:78px 96px,112px 87px,133px 124px;background-position:0 0,22px 28px,50px 7px;opacity:.7}\n.dd-celebrate-show .dd-confetti{animation:ddConfetti 2.2s ease-out both}\n@keyframes ddCardBounce{0%{transform:translateY(35px) scale(.75)}45%{transform:translateY(-14px) scale(1.06)}65%{transform:translateY(5px) scale(.97)}82%{transform:translateY(-5px) scale(1.02)}100%{transform:translateY(0) scale(1)}}\n@keyframes ddBagBounce{0%{transform:translateY(-75px) rotate(-13deg) scale(.65);opacity:0}35%{transform:translateY(15px) rotate(8deg) scale(1.12);opacity:1}55%{transform:translateY(-16px) rotate(-6deg)}75%{transform:translateY(5px) rotate(3deg)}100%{transform:translateY(0) rotate(0) scale(1)}}\n@keyframes ddConfetti{0%{transform:translateY(-35px) rotate(-8deg);opacity:0}25%{opacity:.8}100%{transform:translateY(65px) rotate(10deg);opacity:.2}}\n@keyframes ddCelebrationProgress{from{transform:scaleX(1)}to{transform:scaleX(0)}}\n@media(prefers-reduced-motion:reduce){.dd-celebrate-show .dd-celebrate-card,.dd-celebrate-show .dd-bag,.dd-celebrate-show .dd-confetti{animation:none;transform:none}.dd-celebrate-show .dd-celebrate-progress:after{animation:none}}\n";document.head.appendChild(style)})();
window.DDGetProducts=()=>products;window.DDProductImage=id=>productImages[id];window.DDProductPrice=p=>productPrice(p);

const cartScreenStyles=document.createElement('style');
cartScreenStyles.textContent=`
#cartOverlay .dd-cart-empty{
 --cart-empty-ink:#fff5fa;--cart-empty-muted:#e0c8d4;--cart-empty-accent:#f394bf;--cart-empty-bg:#211923;
 border:1px solid #99647e;border-radius:24px;padding:2rem 1.25rem;text-align:center;
 background:radial-gradient(ellipse at 50% 15%,#73385166,transparent 70%),var(--cart-empty-bg);color:var(--cart-empty-ink)
}
html[data-dd-store-theme=light] #cartOverlay .dd-cart-empty{
 --cart-empty-ink:#321c29;--cart-empty-muted:#654755;--cart-empty-accent:#a3235b;--cart-empty-bg:#fff8fc;
 background:radial-gradient(ellipse at 50% 15%,#f4cadd,transparent 70%),var(--cart-empty-bg)
}
#cartOverlay .dd-cart-empty-mark{display:grid;place-items:center;width:68px;height:68px;margin:0 auto 1rem;color:var(--cart-empty-accent)}
#cartOverlay .dd-cart-empty-mark svg{width:48px;height:48px}
#cartOverlay .dd-cart-empty h3{margin:0;font-size:clamp(1.35rem,6vw,1.8rem);color:var(--cart-empty-ink)}
#cartOverlay .dd-cart-empty p{margin:.55rem 0 1.2rem;color:var(--cart-empty-muted)}
#cartOverlay .dd-cart-empty a{display:inline-flex;justify-content:center;align-items:center;min-height:46px;padding:.5rem 1.1rem;border-radius:12px;background:#972456;color:#fff;font-weight:750;text-decoration:none}
#cartOverlay .dd-cart-empty a:focus-visible{outline:2px solid var(--cart-empty-accent);outline-offset:4px}
#cartOverlay .dd-cart-is-empty [onclick="openCheckout()"][hidden],#cartOverlay .dd-cart-is-empty .dd-cart-intro button{display:none!important}
@media(max-width:767px){
 html.dd-premium-mobile #cartOverlay.open{bottom:var(--dd-cart-nav-height,calc(72px + env(safe-area-inset-bottom,0px)))!important;z-index:90000!important;pointer-events:none!important}
 html.dd-premium-mobile body:has(#cartOverlay.open) .dd-mobile-bottom-nav{display:grid!important;visibility:visible!important;z-index:2147483647!important;pointer-events:auto!important}
 html.dd-premium-mobile #cartOverlay.open .drawer{width:100%!important;height:100%!important;max-height:100%!important;bottom:0!important;box-sizing:border-box;overscroll-behavior:contain;pointer-events:auto!important}
 html.dd-premium-mobile #cartOverlay.open .drawer > .close{display:none!important}
 html.dd-premium-mobile #cartOverlay .dd-cart-summary > :is(h3,div:not(.dd-cart-total)){display:none}
 html.dd-premium-mobile #cartOverlay .dd-cart-summary .dd-cart-total{margin-top:0}
}
`;
document.head.append(cartScreenStyles);
