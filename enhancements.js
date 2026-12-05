/* Done Deal: progressive, browser-only storefront upgrades. No live order/payment claims. */
(function(){
'use strict';
const get=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let wishlist=get('ddWishlist',[]), comparison=get('ddCompare',[]), onlyWishlist=false;
let customPrices=get('ddPrices',{}), customProducts=get('ddCustomProducts',[]);
for(const p of customProducts){if(!products.some(x=>x.id===p.id))products.push(p)}
function price(p){return customPrices[p.id]!==undefined?Number(customPrices[p.id]):productPrice(p)}
const originalRender=render;
const budgetFilter=document.getElementById('budgetFilter');
const useFilter=document.createElement('select');
const filters=document.createElement('div');
filters.style.cssText='display:flex;flex-wrap:wrap;gap:10px;margin:12px 0';
function filterControl(label,select,options){
 const wrap=document.createElement('label');
 wrap.append(label+' ',select);
 select.replaceChildren(...options.map(([value,text])=>new Option(text,value)));
 filters.append(wrap);
}
const budget=budgetFilter||document.createElement('select');
filterControl('Budget',budget,[['0','Any budget'],['15000','Up to ₱15,000'],['25000','Up to ₱25,000'],['40000','Up to ₱40,000']]);
filterControl('Shop by use',useFilter,[['','Any use'],['gaming','Gaming'],['photos','Photos'],['everyday','Everyday'],['work','Work']]);
document.getElementById('catalog').before(filters);
render=function(){
 originalRender();
 const max=Number(budget.value);
 const byId=new Map(products.map(product=>[product.id,product]));
 let shown=0;
 document.querySelectorAll('#catalog .product[data-dd-product]').forEach(el=>{
  const p=byId.get(el.dataset.ddProduct);
  if(!p)return;
  const cost=price(p);
  const available=(!max&&!useFilter.value)||variantList(p).some(([variant,amount])=>
   liveStock[cartKey(p.id,variant)]>0&&(!max||amount<=max));
  const visible=available&&(!onlyWishlist||wishlist.includes(p.id))&&
   (!useFilter.value||(p.profile?.uses||[]).includes(useFilter.value));
  el.style.display=visible?'':'none';
  if(visible)shown++;
const visual=el.querySelector('.visual');if(p.image&&/^https:\/\//.test(p.image)){const mini=visual.querySelector('.mini');if(mini)mini.outerHTML='<img class="productPhoto" alt="Product photo">';const image=visual.querySelector('.productPhoto');image.src=p.image;image.onerror=()=>{image.style.display='none'};}
const wish=document.createElement('button');wish.type='button';wish.className='wishButton'+(wishlist.includes(p.id)?' on':'');wish.setAttribute('aria-label','Toggle wishlist for '+p.name);wish.textContent=wishlist.includes(p.id)?'♥':'♡';wish.onclick=()=>{wishlist=wishlist.includes(p.id)?wishlist.filter(x=>x!==p.id):[...wishlist,p.id];put('ddWishlist',wishlist);render()};visual.append(wish);
const cp=document.createElement('button');cp.type='button';cp.className='outline compareBtn';cp.textContent=comparison.includes(p.id)?'✓ In comparison':'⇄ Compare';cp.onclick=()=>{comparison=comparison.includes(p.id)?comparison.filter(x=>x!==p.id):comparison.length<3?[...comparison,p.id]:comparison;put('ddCompare',comparison);render()};el.querySelector('.actions').append(cp);
if(customPrices[p.id]!==undefined){const elPrice=el.querySelector('.price');elPrice.innerHTML=money(cost)+'<small>Demo selling price set in this browser</small>'}
});document.getElementById('resultCount').textContent=shown+' products';const count=document.getElementById('compareCount');if(count)count.textContent=comparison.length;const toggle=document.getElementById('wishlistToggle');if(toggle)toggle.textContent=onlyWishlist?'♥ Show all phones':'♡ Wishlist';};
// Comparison selection must have a visible entry point to open the modal.
const compareLauncher=document.createElement('button');
compareLauncher.type='button';
compareLauncher.id='ddCompareLauncher';
compareLauncher.className='dd-compare-launcher';
compareLauncher.setAttribute('aria-label','Open smartphone comparison');
compareLauncher.addEventListener('click',()=>window.openCompare());
document.body.append(compareLauncher);
function syncCompareLauncher(){
  const count=comparison.filter(id=>products.some(p=>p.id===id)).length;
  compareLauncher.hidden=count===0;
  compareLauncher.textContent='Compare '+count+' phone'+(count===1?'':'s')+' →';
}
const previousComparisonRender=render;
render=function(){previousComparisonRender();syncCompareLauncher()};
syncCompareLauncher();
window.toggleWishlist=()=>{onlyWishlist=!onlyWishlist;render()};
window.openCompare=()=>{
  closeOverlay();
  const selected=comparison.map(id=>products.find(p=>p.id===id)).filter(Boolean);
  const body=document.getElementById('compareBody');
  body.replaceChildren();
  if(!selected.length){body.textContent='Choose up to three products using the Compare buttons in the catalog.'}
  else{
    const label=document.createElement('label');
    const differences=document.createElement('input');
    differences.type='checkbox';
    differences.disabled=selected.length<2;
    label.append(differences,' Show differences only');
    const scroll=document.createElement('div');
    scroll.style.overflowX='auto';
    const table=document.createElement('table');
    table.className='specTable';
    const heading=table.createTHead().insertRow();
    heading.append(document.createElement('th'));
    for(const product of selected){
      const cell=document.createElement('th');
      cell.scope='col';
      cell.textContent=product.brand+' '+product.name;
      cell.style.minWidth='8rem';
      heading.append(cell);
    }
    const tbody=table.createTBody();
    const rows=[
      ['Price',product=>money(productPrice(product))],
      ...[
 ['condition','Condition'],['battery','Battery'],['camera','Camera'],['display','Display'],
 ['warranty_provider','Warranty provider'],['warranty_term','Warranty coverage'],
 ['warranty_claim','How to claim'],['delivery','Delivery'],['pickup','Pickup']
].map(([key,title])=>[title,product=>product.profile?.[key]||'Not listed'])
    ];
    function paint(){
      tbody.replaceChildren();
      for(const [title,value] of rows){
        const values=selected.map(value);
        if(differences.checked&&new Set(values).size===1)continue;
        const row=tbody.insertRow();
        const th=document.createElement('th');
        th.scope='row';
        th.textContent=title;
        row.append(th);
        for(const text of values)row.insertCell().textContent=text;
      }
      if(!tbody.rows.length){
        const cell=tbody.insertRow().insertCell();
        cell.colSpan=selected.length+1;
        cell.textContent='No differences in the listed details.';
      }
    }
    differences.onchange=paint;
    paint();
    scroll.append(table);
    body.append(label,scroll);
  }
  document.getElementById('compareOverlay').classList.add('open');
};
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
window.openAdmin=()=>{closeOverlay();const count=products.length,priced=products.filter(p=>price(p)!=null).length;document.getElementById('adminStats').innerHTML='<div class="adminStat">Products<b>'+count+'</b></div><div class="adminStat">Priced models<b>'+priced+'</b></div><div class="adminStat">Cart items<b>'+Object.values(cart).reduce((a,b)=>a+Number(b),0)+'</b></div>';document.getElementById('adminProducts').innerHTML=products.map(p=>'<div class="adminRow"><span>'+escapeHTML(p.brand+' '+p.name)+'</span><label>₱ <input type="number" min="0" step="1" data-id="'+escapeHTML(p.id)+'" placeholder="Price" value="'+(customPrices[p.id]??'')+'"></label><button type="button" data-save="'+escapeHTML(p.id)+'">Save</button></div>').join('');document.querySelectorAll('#adminProducts button').forEach(b=>b.onclick=()=>{const id=b.dataset.save;const v=[...document.querySelectorAll('#adminProducts input')].find(x=>x.dataset.id===id).value;if(v==='')delete customPrices[id];else customPrices[id]=Math.max(0,Math.round(Number(v)));put('ddPrices',customPrices);render();openAdmin()});document.getElementById('adminOverlay').classList.add('open')};
window.resetDemo=()=>{if(!confirm('Clear local demo products and selling prices on this browser?'))return;customProducts.forEach(p=>{const i=products.findIndex(x=>x.id===p.id);if(i>=0)products.splice(i,1)});customProducts=[];customPrices={};put('ddCustomProducts',[]);put('ddPrices',{});render();openAdmin()};
document.getElementById('adminAddForm').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target),model=String(d.get('model')).trim();if(!model)return;const image=String(d.get('image')).trim();const p={id:'Custom-'+Date.now(),brand:String(d.get('brand')),name:model,desc:String(d.get('description')).trim(),spec:String(d.get('spec')).trim(),tag:'New',image:/^https:\/\//.test(image)?image:'',price:null};products.push(p);customProducts.push(p);if(d.get('price')!=='')customPrices[p.id]=Math.round(Number(d.get('price')));put('ddCustomProducts',customProducts);put('ddPrices',customPrices);e.target.reset();render();openAdmin()};
// Product prices set in local demo are displayed as such; variant SRPs remain unchanged.
const oldDetail=detail;detail=function(id){oldDetail(id);const p=products.find(x=>x.id===id);if(!p)return;const body=document.getElementById('detailBody');if(p.image&&/^https:\/\//.test(p.image)){const visual=body.querySelector('.visual');if(visual){visual.innerHTML='<img class="detailPhoto" alt="Product photo">';visual.querySelector('img').src=p.image;}}
if(customPrices[id]!==undefined){const el=body.querySelector('.detailPrice');if(el)el.textContent=money(price(p));const note=body.querySelector('.detailPriceNote');if(note)note.textContent='Demo selling price set in this browser; verify stock and final quotation.';}};
// The existing cart and checkout remain clearly labeled as demos, not real orders.
budget.addEventListener('change',()=>render());
useFilter.addEventListener('change',()=>render());
render();
})();
