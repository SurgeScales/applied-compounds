/* Browser-only transport for the retained admin screens. No network or database access.
   All values are local fixtures. Replace this adapter with authenticated server endpoints
   before operating a real store. Amounts in admin inventory/orders are dollars; catalog,
   storefront orders, protection and affiliate balances use integer cents. */
import {brand} from '@/config/brand';
import {products,baseProductDetails,publishedCatalog,publishedHiddenIds,effectiveHiddenIds,featuredRank,Product} from './catalog';
import {stockKey,stockOf,normalizeCart} from './commerce';
import {basePrices,applyDemoSettings,slugFromName} from './demo-settings';
import {ALL_PERMISSIONS} from './admin-types';
import {normalizePaymentSettings,validatePaymentSettings} from './payment-settings';
type Row=Record<string,any>; // Legacy screen DTO boundary, validated on every mutation below.
const OWNER='owner@example.invalid';
const now=()=>new Date().toISOString();
const uid=()=>crypto.randomUUID();
const round=(n:number)=>Math.round(n*100)/100;
const fail=(message:string):never=>{throw new Error(message);};
const numeric=(v:unknown,label:string,integer=false)=>{const n=Number(v);if(!Number.isFinite(n)||n<0||(integer&&!Number.isInteger(n)))fail(`${label} must be a valid non-negative ${integer?'whole ':''}number.`);return n;};
const response=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
const person=(id:string,firstName:string,lastName:string,email:string,status='verified')=>({_id:id,firstName,lastName,email,phone:'',organizationType:'research_labs',organization:'Sample Research Lab',organizationDisplay:'Sample Research Lab',role:'customer',emailVerified:true,verificationStatus:status,marketingOptIn:true,createdAt:now(),updatedAt:now(),isHeadAdmin:false,adminAccess:null});
function seedAdmin(){
 const inventory=products.flatMap(p=>p.variants.map((v,i)=>({_id:`${p.code}-${i+1}`,name:p.name,dose:v.size,unit:'vial',sku:`${p.code}-${i+1}`,category:p.category,price:v.price/100,cost:round(v.price*.0035),stock:v.stock,minStock:5,leadDays:7,notes:'Sample inventory and cost. Replace before launch.',catalogSlug:p.id,catalogUnitSize:v.size})));
 const members=[person('demo-researcher','Demo','Researcher','researcher@example.invalid'),person('demo-pending','Casey','Sample','casey@example.invalid','pending')];
 const orders=[1,3,6].map((days,i)=>{const p=inventory.filter(r=>r.stock>3)[i];const qty=i+1,total=round(p.price*qty);return {_id:`sample-order-${i}`,orderRef:`AC-DEMO-100${i}`,customer:['Sample Laboratory','Demo Researcher','Example Institute'][i],contact:'researcher@example.invalid',channel:i?'online':'in_person',payment:'other',items:[{productId:p._id,sku:p.sku,name:p.name,dose:p.dose,qty,unitPrice:p.price,lineTotal:total,cogs:p.cost*qty,catalogSlug:p.catalogSlug}],subtotal:total,discount:0,shipping:0,protection:0,total,netTotal:total,paymentFee:0,voided:false,createdAt:new Date(Date.now()-days*86400000).toISOString(),note:'Synthetic demonstration order — no real payment.'};});
 const affiliate={id:'demo-partner',displayName:'Sample Research Network',userId:'demo-pending',status:'pending',couponCode:'',requestedCouponCode:'RESEARCH10',usernameSnapshot:'sample-research',promotionPlatform:'Website',promotionLink:'',audienceSize:'Sample audience',applicationMessage:'Demonstration partner application.',payoutEmail:'partner@example.invalid',totalOrders:0,totalCommissionEarnedCents:0,totalCommissionPaidCents:0,pendingCommissionCents:0,availableCents:0,payoutPendingCents:0,totalClicks:0,createdAt:now(),approvedAt:null,approvedBy:'',notes:'',rejectionFeedback:'',rejectionReason:'',userEmail:'partner@example.invalid',userFirstName:'Sample',userLastName:'Partner',userPhone:'',userOrganization:'Example Network',userVerificationStatus:'verified'};
 const approved={...affiliate,id:'demo-approved-partner',displayName:'Example Lab Collective',userEmail:'collective@example.invalid',payoutEmail:'collective@example.invalid',status:'approved',couponCode:'LABCOLLECTIVE10',approvedAt:now()};
 return {inventory,orders,movements:[],customers:members,users:[{_id:'demo-owner',email:OWNER,name:'Applied Compounds Owner',grantedBy:'Local demo',grantedAt:now(),isActive:true,permissions:[...ALL_PERMISSIONS],lastAccessAt:now()}],prices:{},promos:[{id:'welcome',code:'APPLIED10',discountPercent:10,active:true,label:'Email welcome',redemptionCount:0,createdAt:now(),showInAnnouncementBar:false},{id:approved.id,code:approved.couponCode,discountPercent:10,active:true,label:'Sample partner offer',redemptionCount:0,createdAt:now(),showInAnnouncementBar:false}],broadcasts:[],coas:[],affiliates:[affiliate,approved],affiliateOrders:[{id:'commission-demo-1',orderId:'AC-DEMO-COMMISSION-01',affiliateId:approved.id,commissionAmountCents:2500,status:'approved',createdAt:now()},{id:'commission-demo-2',orderId:'AC-DEMO-COMMISSION-02',affiliateId:approved.id,commissionAmountCents:500,status:'pending',createdAt:now()}],payouts:[{id:'payout-demo-1',affiliateId:approved.id,affiliateDisplayName:approved.displayName,contactEmail:approved.userEmail,contactPhone:'',amountCents:1000,status:'pending',requestedAt:now()}],logs:[],voided:[]};
}
function read():Row{
 const raw=JSON.parse(localStorage.getItem(brand.storageKey)||'{}');
 if(!raw.stock)raw.stock={};if(!raw.orders)raw.orders=[];if(!raw.requests)raw.requests=[];
 if(!raw.admin){raw.admin=seedAdmin();commit(raw,false);}
 applyDemoSettings(raw);
 return raw;
}
function commit(data:Row,log=true){
 if(log)data.admin.logs.unshift({email:OWNER,name:'Applied Compounds Owner',action:'Local workspace update',timestamp:now(),ipAddress:'Local demo'});
 data.admin.logs=data.admin.logs.slice(0,100);
 if(Array.isArray(data.cart))data.cart=normalizeCart(data.cart,data.stock);
 // Persist before notifying the UI: a quota failure must not be reported as success.
 localStorage.setItem(brand.storageKey,JSON.stringify(data));
 applyDemoSettings(data);
 window.dispatchEvent(new Event('applied-compounds-data-changed'));
}
function inventory(data:Row):Row[]{return data.admin.inventory.map((p:Row)=>({...p,name:products.find(product=>product.id===p.catalogSlug)?.name??p.name,sold30:allOrders(data).filter(o=>!o.voided&&within(o.createdAt,'30d')).flatMap(o=>o.items).filter((l:Row)=>l.sku===p.sku).reduce((n:number,l:Row)=>n+l.qty,0),stock:p.catalogSlug?stockOf(p.catalogSlug,p.catalogUnitSize,data.stock):p.stock,price:p.catalogSlug?(data.admin.prices[stockKey(p.catalogSlug,p.catalogUnitSize)]??basePrices[stockKey(p.catalogSlug,p.catalogUnitSize)]??Math.round(p.price*100))/100:p.price}));}
function move(data:Row,p:Row,next:number,reason:string,orderRef=''){
 const previous=p.catalogSlug?stockOf(p.catalogSlug,p.catalogUnitSize,data.stock):p.stock;
 if(next===previous)return;
 if(p.catalogSlug)data.stock[stockKey(p.catalogSlug,p.catalogUnitSize)]=next;
 const stored=data.admin.inventory.find((r:Row)=>r._id===p._id);if(stored)stored.stock=next;
 data.admin.movements.unshift({_id:uid(),productId:p._id,sku:p.sku,name:p.name,dose:p.dose,direction:next>previous?'in':'out',qty:Math.abs(next-previous),reason,note:'Local demo',orderRef,createdAt:now()});
}
function shopOrders(data:Row):Row[]{return data.orders.map((o:Row)=>({_id:o.number,orderRef:o.number,customer:o.address?.name||o.email,contact:o.email,channel:'online',payment:'other',items:o.lines.map((l:Row)=>{const p=data.admin.inventory.find((r:Row)=>r.catalogSlug===l.id&&r.catalogUnitSize===l.size);return {productId:p?._id,sku:p?.sku||l.id,name:l.name,dose:l.size,qty:l.quantity,unitPrice:l.price/100,lineTotal:l.price*l.quantity/100,cogs:(p?.cost??0)*l.quantity,catalogSlug:l.id};}),subtotal:o.lines.reduce((n:number,l:Row)=>n+l.price*l.quantity,0)/100,discount:(o.savings??0)/100,shipping:(o.shipping??0)/100,protection:(o.protection??0)/100,total:o.total/100,netTotal:o.total/100,paymentFee:0,voided:data.admin.voided.includes(o.number),createdAt:o.date,checkoutId:o.number,note:'Storefront demo order. No payment collected.'}));}
const allOrders=(data:Row):Row[]=>[...data.admin.orders,...shopOrders(data)].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
function within(date:string,range:string){const t=new Date(date).getTime(),start=new Date();if(range==='all')return true;if(range==='ytd')start.setMonth(0,1);else if(range==='today')start.setHours(0,0,0,0);else start.setTime(Date.now()-(parseInt(range)||30)*86400000);return t>=start.getTime();}
function priceRows(data:Row){return [...products].sort((a,b)=>featuredRank(a.id)-featuredRank(b.id)).flatMap(p=>p.variants.map(v=>{const key=stockKey(p.id,v.size);return {slug:p.id,urlSlug:p.slug,name:p.name,shortName:p.name,unitSize:v.size,defaultPriceCents:basePrices[key],overridePriceCents:data.admin.prices[key]??null,effectivePriceCents:data.admin.prices[key]??basePrices[key]};}));}
function allCustomers(data:Row):Row[]{const rows=[...data.admin.customers];for(const p of [data.user,...data.orders.map((o:Row)=>({name:o.address?.name,email:o.email}))].filter(Boolean)){if(!p.email||(data.admin.deletedCustomerEmails??[]).includes(p.email)||rows.some(r=>r.email===p.email))continue;const [firstName,...last]=String(p.name||'Demo Researcher').split(' ');rows.push(person('local-'+p.email,firstName,last.join(' '),p.email));}return rows;}
function subscribers(data:Row):Row[]{const emails=new Map<string,Row>();for(const p of data.admin.customers.filter((p:Row)=>p.marketingOptIn))emails.set(p.email,{email:p.email,source:'demo-account',createdAt:p.createdAt});for(const r of data.requests.filter((r:Row)=>['newsletter','email list'].includes(String(r.kind).toLowerCase())))emails.set(r.email,{email:r.email,source:'storefront',createdAt:r.date});return [...emails.values()];}
function affiliates(data:Row):Row[]{const result=data.admin.affiliates.map((a:Row)=>({...a}));for(const r of data.requests.filter((r:Row)=>String(r.kind).toLowerCase().includes('partner')))if(!result.some((a:Row)=>a.userEmail===r.email)){result.push({...result[0],id:r.id,userEmail:r.email,displayName:r.subject,status:'pending',couponCode:'',requestedCouponCode:'',createdAt:r.date});}return result.map((a:Row)=>{const orders=data.admin.affiliateOrders.filter((o:Row)=>o.affiliateId===a.id),payouts=data.admin.payouts.filter((p:Row)=>p.affiliateId===a.id);return {...a,totalOrders:orders.length,totalCommissionEarnedCents:orders.filter((o:Row)=>['approved','paid'].includes(o.status)).reduce((n:number,o:Row)=>n+o.commissionAmountCents,0),totalCommissionPaidCents:payouts.filter((p:Row)=>p.status==='paid').reduce((n:number,p:Row)=>n+p.amountCents,0),pendingCommissionCents:orders.filter((o:Row)=>o.status==='pending').reduce((n:number,o:Row)=>n+o.commissionAmountCents,0),availableCents:Math.max(0,orders.filter((o:Row)=>o.status==='approved').reduce((n:number,o:Row)=>n+o.commissionAmountCents,0)-payouts.reduce((n:number,p:Row)=>n+p.amountCents,0)),payoutPendingCents:payouts.filter((p:Row)=>p.status==='pending').reduce((n:number,p:Row)=>n+p.amountCents,0)};});}
export async function adminDemoRequest(input:string,options:RequestInit={}):Promise<Response>{
 try{
  const url=new URL(input,'http://applied-compounds.local'),route=url.pathname.replace('/api/admin/',''),method=options.method||'GET';
  if(!url.pathname.startsWith('/api/admin/'))return response({error:'Unknown local operation.'},404);
  const body=typeof options.body==='string'?JSON.parse(options.body):{},data=read(),a=data.admin;
  if(route==='auth/session')return response({admin:{email:OWNER,name:'Applied Compounds Owner',isHeadAdmin:true,permissions:[...ALL_PERMISSIONS]}});
  if(route==='integrations/status')return response({openai:{configured:false},paymentGateway:{configured:false},shipping:{configured:false},email:{configured:false}});
  if(route==='payment/test-connection')return response({config:{configured:false,missing:['Applied Compounds backend'],apiHost:null,siteUrl:'',callbackUrl:''},connection:null,embeddedEndpoint:null,error:'Not connected. This local demo does not make payment requests.'});
  if(route==='orders/sync-fulfillment'||route==='orders/refresh-shipment')return response({error:'Shipping is not connected. No shipment or customer message was created.'},503);
  if(route==='payment-settings'){
   if(method==='GET')return response({configured:false,settings:normalizePaymentSettings(a.paymentSettings)});
   if(method!=='PUT')fail('Unsupported payment settings operation.');
   const settings=normalizePaymentSettings(body.settings);const problem=validatePaymentSettings(settings);if(problem)fail(problem);
   a.paymentSettings=settings;commit(data);return response({configured:false,settings});
  }
  if(route==='inventory/sync-supplier-prices')return response({error:'Supplier pricing is not connected. Edit costs in inventory; no supplier list was carried over.'},503);
  if(route==='inventory'){
   if(method==='GET')return response({products:inventory(data)});
   const id=body.id||url.searchParams.get('id'),existing=inventory(data).find(p=>p._id===id);
   if(method==='DELETE'){
    if(!existing)fail('Inventory item not found.');if(allOrders(data).some(o=>!o.voided&&o.items.some((l:Row)=>l.productId===existing!._id)))fail('This SKU is used by an active order. Keep the SKU and adjust its stock instead.');move(data,existing!,0,'adjustment');a.inventory=a.inventory.filter((p:Row)=>p._id!==id);commit(data);return response({ok:true});
   }
   if(!['POST','PATCH'].includes(method))fail('Unsupported inventory operation.');
   if(method==='PATCH'&&!existing)fail('Inventory item not found.');
   const next:Row={...(existing||{_id:uid(),name:'',dose:'',unit:'vial',stock:0,price:0,cost:0,minStock:0,leadDays:0}),...body};delete next.id;
   if(!next.name?.trim()||!next.sku?.trim())fail('Product name and SKU are required.');
   if(a.inventory.some((p:Row)=>p.sku===next.sku&&p._id!==next._id))fail('That SKU already exists.');
   for(const key of ['price','cost','stock','minStock','leadDays'])next[key]=numeric(next[key],key,['stock','minStock','leadDays'].includes(key));
   if(next.catalogSlug){
    const product=products.find(p=>p.id===next.catalogSlug),variant=product?.variants.find(v=>v.size===next.catalogUnitSize);
    if(!variant)fail('Select an existing catalog product and vial size.');
    if(a.inventory.some((p:Row)=>p._id!==next._id&&p.catalogSlug===next.catalogSlug&&p.catalogUnitSize===next.catalogUnitSize))fail('Another SKU already manages that catalog size. Edit the existing SKU.');
   }
   if(existing)a.inventory=a.inventory.map((p:Row)=>p._id===next._id?next:p);else a.inventory.push(next);
   const previous=existing||{...next,stock:0};move(data,{...previous,catalogSlug:next.catalogSlug,catalogUnitSize:next.catalogUnitSize},next.stock,'adjustment');
   if(next.catalogSlug){data.stock[stockKey(next.catalogSlug,next.catalogUnitSize)]=next.stock;if(body.price!==undefined)a.prices[stockKey(next.catalogSlug,next.catalogUnitSize)]=Math.round(next.price*100);}
   commit(data);return response({product:next});
  }
  if(route==='catalog-export'&&method==='GET')return response({catalog:{products:{...publishedCatalog.products,...(a.productDetails??{})},prices:{...publishedCatalog.prices,...a.prices},hidden:effectiveHiddenIds(a).sort()}});
  if(route==='catalog-details'){
   if(method!=='PATCH')fail('Unsupported product details operation.');
   const product=products.find(p=>p.id===body.id);if(!product)fail('Unknown catalog product.');
   const name=String(body.name??'').trim(),slug=String(body.urlSlug??'').trim();
   if(name.length<2||name.length>120)fail('Product name must be between 2 and 120 characters.');
   if(slug.length>96||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))fail('Use lowercase letters, numbers and single hyphens for the URL.');
   if(products.some(p=>p.id!==product!.id&&[p.id,p.slug,...(p.aliases??[])].includes(slug)))fail('That URL belongs to another product, including an earlier URL. Choose a different URL.');
   const old=a.productDetails?.[product!.id]??baseProductDetails[product!.id];
   const aliases=[...new Set([...(old.aliases??[]),old.slug,product!.id])].filter(value=>value!==slug);
   a.productDetails={...(a.productDetails??{}),[product!.id]:{name,slug,aliases}};
   a.inventory=a.inventory.map((row:Row)=>row.catalogSlug===product!.id?{...row,name}:row);
   commit(data);return response({product:{id:product!.id,name,urlSlug:slug}});
  }
  if(route==='catalog-pricing'){
   if(method==='GET')return response({rows:priceRows(data)});
   let saved=0,removed=0;
   for(const u of body.updates??[]){const key=stockKey(u.slug,u.unitSize);if(basePrices[key]===undefined)fail('Unknown catalog variant.');if(u.priceCents===null){delete a.prices[key];removed++;}else{const n=numeric(u.priceCents,'Price',true);if(n<=0)fail('Price must be greater than zero.');a.prices[key]=n;saved++;}}
   commit(data);return response({rows:priceRows(data),saved,removed});
  }
  if(route==='catalog-products'){
   if(method==='GET')return response({custom:a.customProducts??[],hidden:effectiveHiddenIds(a)});
   if(method==='POST'){
    if(!(options.body instanceof FormData))fail('Enter the material details.');
    const f=options.body as FormData,value=(key:string)=>String(f.get(key)||'').trim();
    const name=value('name'),category=value('category'),description=value('description');
    if(name.length<2||name.length>120)fail('Material name must be between 2 and 120 characters.');
    if(!['Single compounds','Blends','Solutions'].includes(category))fail('Choose a material category.');
    if(description.length<5)fail('Add a short description.');
    let variants:{size:string;price:number;stock:number}[];
    try{variants=JSON.parse(value('variants')||'[]');}catch{return fail('Invalid vial presentations.');}
    if(!Array.isArray(variants)||!variants.length)fail('Add at least one vial size.');
    variants=variants.map(v=>{const size=String(v.size||'').trim();if(!size)fail('Every presentation needs a size.');const price=numeric(v.price,'Price',true);const stock=numeric(v.stock,'Stock',true);if(price<=0)fail('Price must be greater than zero.');return {size,price,stock};});
    const slug=slugFromName(name);if(!slug)fail('Choose a name that produces a valid URL.');
    if(products.some(p=>[p.id,p.slug,...(p.aliases??[])].includes(slug)))fail('That name produces a URL already in use. Choose a different name.');
    const id='custom-'+slug+'-'+uid().slice(0,6);
    const used=new Set(products.map(p=>p.code));let n=products.length+1,code=`AC-${String(n).padStart(3,'0')}`;while(used.has(code)){n++;code=`AC-${String(n).padStart(3,'0')}`;}
    let image='/images/reference-vial.webp';
    const file=f.get('image');
    if(file instanceof File&&file.size){
     if(file.size>2000000)fail('Choose an image smaller than 2 MB.');
     if(!file.type.startsWith('image/'))fail('Choose an image file.');
     image=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Unable to read the image.'));reader.readAsDataURL(file);});
    }
    const product:Product={id,slug,aliases:[],name,category,description,variants,image,imageSize:variants[0]?.size??null,eligible:true,code};
    a.customProducts=[...(a.customProducts??[]),product];
    for(const v of variants){const sku=`${code}-${v.size.replace(/[^a-zA-Z0-9]+/g,'')}`;a.inventory.push({_id:sku,name,dose:v.size,unit:'vial',sku,category,price:v.price/100,cost:round(v.price*.0035),stock:v.stock,minStock:5,leadDays:7,notes:'Added from the admin workspace.',catalogSlug:id,catalogUnitSize:v.size});}
    commit(data);return response({product});
   }
   if(method==='PATCH'){
    const id=body.id;if(!products.some(p=>p.id===id))fail('Unknown material.');
    const hidden=new Set<string>(a.hiddenProducts??[]),shown=new Set<string>(a.shownProducts??[]);
    if(body.hidden){shown.delete(id);if(!publishedHiddenIds.includes(id))hidden.add(id);}
    else{hidden.delete(id);if(publishedHiddenIds.includes(id))shown.add(id);}
    a.hiddenProducts=[...hidden];a.shownProducts=[...shown];commit(data);return response({ok:true,hidden:effectiveHiddenIds(a)});
   }
   if(method==='DELETE'){
    const id=body.id||url.searchParams.get('id');
    const custom=(a.customProducts??[]).find((p:Product)=>p.id===id);if(!custom)fail('Only materials added in this workspace can be removed. Hide others instead.');
    if(allOrders(data).some(o=>!o.voided&&o.items.some((l:Row)=>l.catalogSlug===id)))fail('This material is used by an active order. Hide it instead of removing it.');
    a.customProducts=(a.customProducts??[]).filter((p:Product)=>p.id!==id);
    a.inventory=a.inventory.filter((row:Row)=>row.catalogSlug!==id);
    a.hiddenProducts=(a.hiddenProducts??[]).filter((hid:string)=>hid!==id);a.shownProducts=(a.shownProducts??[]).filter((hid:string)=>hid!==id);
    commit(data);return response({ok:true});
   }
   fail('Unsupported catalog product operation.');
  }
  if(route==='orders'){
   if(method==='GET'){const search=(url.searchParams.get('search')||'').toLowerCase(),orders=allOrders(data).filter(o=>within(o.createdAt,url.searchParams.get('range')||'all')&&JSON.stringify([o.customer,o.note,o.orderRef,o.channel]).toLowerCase().includes(search));const active=orders.filter(o=>!o.voided),total=round(active.reduce((n,o)=>n+o.total,0));return response({orders,total,grossTotal:total,netTotal:total,processingFees:0});}
   if(method==='POST'){
    if(!Array.isArray(body.items)||!body.items.length)fail('Add at least one item.');
    const inv=inventory(data),needed=new Map<string,number>();
    const items=body.items.map((line:Row)=>{const p=inv.find(p=>p._id===line.productId);if(!p)fail('Unknown inventory item.');const qty=numeric(line.qty,'Quantity',true),unitPrice=numeric(line.unitPrice,'Unit price');if(qty<1)fail('Quantity must be at least one.');needed.set(p!._id,(needed.get(p!._id)??0)+qty);return {productId:p!._id,sku:p!.sku,name:p!.name,dose:p!.dose,qty,unitPrice,lineTotal:round(qty*unitPrice),cogs:round(qty*p!.cost),catalogSlug:p!.catalogSlug};});
    for(const [id,qty]of needed){const p=inv.find(p=>p._id===id)!;if(qty>p.stock)fail(`${p.name} ${p.dose}: only ${p.stock} available.`);}
    const subtotal=round(items.reduce((n:number,l:Row)=>n+l.lineTotal,0)),discount=numeric(body.discount||0,'Discount');if(discount>subtotal)fail('Discount cannot exceed the subtotal.');
    const shipping=numeric(body.shipping||0,'Shipping'),total=round(subtotal-discount+shipping);
    const order={_id:uid(),orderRef:'AC-'+Date.now().toString(36).toUpperCase(),customer:body.customer||'Walk-in',contact:body.contact||'',channel:body.channel||'in_person',payment:body.payment||'other',note:body.note||'',items,subtotal,discount,shipping,protection:0,total,netTotal:total,paymentFee:0,voided:false,createdAt:now()};
    for(const[id,qty]of needed){const p=inv.find(p=>p._id===id)!;move(data,p,p.stock-qty,'order',order.orderRef);}a.orders.unshift(order);commit(data);return response({order});
   }
   if(method==='PATCH'){
    const order=allOrders(data).find(o=>o._id===body.id);if(!order)fail('Order not found.');
    if(!order!.voided&&body.voided===true){
     const inv=inventory(data);for(const line of order!.items){const p=inv.find(p=>p._id===line.productId);if(p){const current=p.catalogSlug?stockOf(p.catalogSlug,p.catalogUnitSize,data.stock):a.inventory.find((r:Row)=>r._id===p._id).stock;move(data,p,current+line.qty,'void',order!.orderRef);}}
     const manual=a.orders.find((o:Row)=>o._id===body.id);if(manual)manual.voided=true;else a.voided.push(body.id);commit(data);
    }return response({ok:true});
   }
  }
  if(route==='movements'){
   const fromShop=shopOrders(data).flatMap(o=>o.items.map((l:Row,i:number)=>({_id:`${o._id}-${i}`,sku:l.sku,name:l.name,dose:l.dose,direction:'out',qty:l.qty,reason:'order',orderRef:o.orderRef,createdAt:o.createdAt})));
   return response({movements:[...a.movements,...fromShop].sort((x:Row,y:Row)=>y.createdAt.localeCompare(x.createdAt))});
  }
  if(route==='dashboard'){
   const orders=allOrders(data).filter(o=>!o.voided&&within(o.createdAt,url.searchParams.get('range')||'30d')),inv=inventory(data),grossRevenue=round(orders.reduce((n,o)=>n+o.total,0)),cost=orders.reduce((n,o)=>n+o.items.reduce((s:number,l:Row)=>s+l.cogs,0),0),profit=round(grossRevenue-cost),unitsSold=orders.reduce((n,o)=>n+o.items.reduce((s:number,l:Row)=>s+l.qty,0),0);
   const chart=new Map<string,Row>(),top=new Map<string,Row>();for(const o of orders){const date=o.createdAt.slice(0,10),r=chart.get(date)||{date,grossRevenue:0,netRevenue:0,profit:0};r.grossRevenue+=o.total;r.netRevenue+=o.total;r.profit+=o.total-o.items.reduce((s:number,l:Row)=>s+l.cogs,0);chart.set(date,r);for(const l of o.items){const p=top.get(l.name)||{name:l.name,units:0,revenue:0};p.units+=l.qty;p.revenue+=l.lineTotal;top.set(l.name,p);}}
   return response({stats:{grossRevenue,netRevenue:grossRevenue,processingFees:0,profit,margin:grossRevenue?profit/grossRevenue*100:0,unitsSold,orderCount:orders.length},chartData:[...chart.values()].sort((a,b)=>a.date.localeCompare(b.date)),topProducts:[...top.values()].sort((a,b)=>b.revenue-a.revenue).slice(0,5),inventoryStats:{skusTracked:inv.length,unitsOnHand:inv.reduce((n,p)=>n+p.stock,0),inventoryCost:inv.reduce((n,p)=>n+p.stock*p.cost,0),reorderNow:inv.filter(p=>p.stock<=p.minStock).length},reorderQueue:inv.filter(p=>p.stock<=p.minStock).slice(0,8),recentOrders:orders.slice(0,6).map(o=>({...o,id:o._id})),pendingAffiliatePayouts:a.payouts.filter((p:Row)=>p.status==='pending')});
  }
  if(route==='customers'){
   const all=allCustomers(data);
   if(method==='GET'){const search=(url.searchParams.get('search')||'').toLowerCase(),status=url.searchParams.get('status')||'all';return response({users:all.filter(u=>(status==='all'||u.verificationStatus===status)&&JSON.stringify(u).toLowerCase().includes(search)),total:all.length,verified:all.filter(u=>u.verificationStatus==='verified').length,pending:all.filter(u=>u.verificationStatus==='pending').length});}
   const p=all.find(u=>u._id===body.id);if(!p)fail('User not found.');if(method==='DELETE'){a.deletedCustomerEmails=[...(a.deletedCustomerEmails??[]),p!.email];a.customers=all.filter(u=>u._id!==body.id);a.users=a.users.map((u:Row)=>u.email===p!.email?{...u,isActive:false}:u);if(data.user?.email===p!.email)data.user=null;commit(data);return response({ok:true});}
   if(!body.email?.includes('@'))fail('Enter a valid email address.');if(all.some(u=>u._id!==p!._id&&u.email===body.email))fail('Email already belongs to another local user.');
   const updated={...p,...body,updatedAt:now(),organizationDisplay:body.organization||null,adminAccess:body.adminAccess?{isActive:!!body.adminAccess.enabled,permissions:body.adminAccess.permissions.filter((p:any)=>ALL_PERMISSIONS.includes(p)),isHeadAdmin:false}:p!.adminAccess};delete updated.id;
   a.customers=all.map(u=>u._id===p!._id?updated:u);if(data.user?.email===p!.email)data.user={email:updated.email,name:`${updated.firstName} ${updated.lastName}`};
   if(updated.adminAccess?.isActive){const staff={_id:p!._id,email:updated.email,name:`${updated.firstName} ${updated.lastName}`,grantedBy:OWNER,grantedAt:now(),isActive:true,permissions:updated.adminAccess.permissions};a.users=[...a.users.filter((u:Row)=>u.email!==p!.email),staff];}else a.users=a.users.map((u:Row)=>u.email===p!.email?{...u,isActive:false}:u);
   commit(data);return response({user:updated});
  }
  if(route==='users'){
   if(method==='GET')return response({users:a.users,logs:a.logs});
   if(!body.email?.includes('@'))fail('Enter a valid email address.');
   if(body.email===OWNER)fail('The demo owner cannot be changed.');
   if(method==='POST'){if(a.users.some((u:Row)=>u.email===body.email))fail('That team member already exists.');a.users.push({_id:uid(),email:body.email,name:body.name,grantedBy:OWNER,grantedAt:now(),isActive:true,permissions:(body.permissions||[]).filter((p:any)=>ALL_PERMISSIONS.includes(p))});}
   else{const u=a.users.find((u:Row)=>u.email===body.email);if(!u)fail('Team member not found.');if(body.permissions)u.permissions=body.permissions.filter((p:any)=>ALL_PERMISSIONS.includes(p));if(typeof body.isActive==='boolean')u.isActive=body.isActive;}
   commit(data);return response({ok:true});
  }
  if(route==='promo-codes'){
   if(method==='GET')return response({promoCodes:a.promos});
   if(method==='POST'){const code=String(body.code||'').trim().toUpperCase(),discountPercent=numeric(body.discountPercent,'Discount');if(!/^[A-Z0-9_-]{3,30}$/.test(code))fail('Use 3–30 letters, numbers, hyphens or underscores.');if(discountPercent<=0||discountPercent>100)fail('Discount must be between 1 and 100%.');if(a.promos.some((p:Row)=>p.code===code))fail('That code already exists.');a.promos.push({id:uid(),code,discountPercent,active:true,label:body.label||'',redemptionCount:0,createdAt:now(),showInAnnouncementBar:false});}
   else{const promo=a.promos.find((p:Row)=>p.id===body.id);if(!promo)fail('Promo code not found.');if(body.active!==undefined)promo.active=!!body.active;if(body.showInAnnouncementBar){a.promos.forEach((p:Row)=>p.showInAnnouncementBar=p.id===body.id);}}
   commit(data);return response({promoCodes:a.promos});
  }
  if(route==='newsletter'){
   const people=subscribers(data);
   if(method==='GET'){const sources=[...new Set(people.map(p=>p.source))].map(source=>({source,count:people.filter(p=>p.source===source).length}));return response({total:people.length,sources,recentSubscribers:people,recentBroadcasts:a.broadcasts,adminEmail:OWNER});}
   if(!body.subject?.trim()||!body.headline?.trim()||!body.body?.trim())fail('Subject, headline and message are required.');
   if(body.ctaUrl&&!/^https?:\/\//i.test(body.ctaUrl))fail('Use a full http or https link.');
   a.broadcasts.unshift({...body,id:uid(),sentBy:OWNER,recipientCount:body.action==='test'?1:people.length,sentCount:0,failedCount:0,createdAt:now()});commit(data);return response({message:'Preview saved in this browser. No email was sent.',failedCount:0,sentCount:0});
  }
  if(route==='coa'){
   if(method==='GET')return response({coas:a.coas});
   const f=options.body;if(!(f instanceof FormData))fail('Choose a PDF and enter the certificate details.');
   const file=(f as FormData).get('pdf');if(!(file instanceof File)||!file.size)fail('A PDF is required.');
   const pdf=file as File;if(pdf.size>1500000)fail('For the local demo, select a PDF smaller than 1.5 MB.');
   if(new TextDecoder().decode((await pdf.arrayBuffer()).slice(0,5))!=='%PDF-')fail('The selected file is not a PDF.');
   const value=(key:string)=>String((f as FormData).get(key)||'').trim();
   if(!products.some(p=>p.id===value('productSlug'))||!value('lotNumber')||!value('coaNumber'))fail('Product, lot and COA number are required.');
   const downloadUrl=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Unable to read PDF.'));reader.readAsDataURL(pdf);});
   const current=read(),coa={id:uid(),productSlug:value('productSlug'),productName:value('productName'),lotNumber:value('lotNumber'),coaNumber:value('coaNumber'),purity:value('purity'),analysisDate:value('analysisDate'),lab:value('lab'),isCurrent:true,downloadUrl,createdAt:now()};current.admin.coas=current.admin.coas.map((c:Row)=>c.productSlug===coa.productSlug?{...c,isCurrent:false}:c);current.admin.coas.unshift(coa);commit(current);return response({coa});
  }
  if(route==='affiliate-me'){
   if(method!=='GET')fail('Method not allowed.');
   const email=String(url.searchParams.get('email')||'').toLowerCase().trim();
   const mine=email?affiliates(data).find((p:Row)=>String(p.userEmail||'').toLowerCase()===email):undefined;
   if(!mine)return response({affiliate:null});
   const promo=a.promos.find((p:Row)=>p.id===mine.id);
   const orders=a.affiliateOrders.filter((o:Row)=>o.affiliateId===mine.id).sort((x:Row,y:Row)=>String(y.createdAt).localeCompare(String(x.createdAt)));
   return response({affiliate:{
    displayName:mine.displayName,status:mine.status,couponCode:mine.couponCode,createdAt:mine.createdAt,approvedAt:mine.approvedAt,
    totalOrders:mine.totalOrders,totalClicks:mine.totalClicks,redemptionCount:promo?.redemptionCount??0,
    totalCommissionEarnedCents:mine.totalCommissionEarnedCents,totalCommissionPaidCents:mine.totalCommissionPaidCents,
    pendingCommissionCents:mine.pendingCommissionCents,availableCents:mine.availableCents,payoutPendingCents:mine.payoutPendingCents,
    rejectionReason:mine.status==='rejected'?mine.rejectionReason:undefined,
   },orders:orders.map((o:Row)=>({id:o.id,orderId:o.orderId,commissionAmountCents:o.commissionAmountCents,status:o.status,createdAt:o.createdAt}))});
  }
  if(route==='affiliates'){
   const all=affiliates(data);
   if(method==='GET')return response({affiliates:all.filter((p:Row)=>!url.searchParams.get('status')||p.status===url.searchParams.get('status')),recentOrders:a.affiliateOrders,recentPayouts:a.payouts});
   a.affiliates=all;
   if(body.action==='order-status'){const order=a.affiliateOrders.find((o:Row)=>o.orderId===body.orderId);if(!order)fail('Commission record not found.');if(!['pending','approved','paid','rejected','refunded'].includes(body.status))fail('Invalid status.');order.status=body.status;}
   else if(body.action==='mark-payout-paid'){const payout=a.payouts.find((p:Row)=>p.id===body.payoutId);if(!payout)fail('Payout record not found.');payout.status='paid';payout.paidAt=now();}
   else{
    const affiliate=a.affiliates.find((p:Row)=>p.id===body.id);if(!affiliate)fail('Partner not found.');
    if(body.action==='approve'||body.action==='unsuspend'){affiliate.status='approved';affiliate.approvedAt=now();affiliate.approvedBy=OWNER;}
    if(body.action==='suspend')affiliate.status='suspended';
    if(body.action==='reject'){affiliate.status='rejected';affiliate.rejectionReason=body.reason;affiliate.rejectionFeedback=body.feedback;affiliate.notes=body.notes;}
    if(['approve','set-code','regenerate-code'].includes(body.action)){
     const code=body.action==='regenerate-code'?'AC'+uid().slice(0,6).toUpperCase():String(body.couponCode||affiliate.couponCode||affiliate.requestedCouponCode||'ACPARTNER10').toUpperCase();
     if(!/^[A-Z0-9_-]{3,30}$/.test(code))fail('Use 3–30 letters, numbers, hyphens or underscores.');
     if(a.promos.some((p:Row)=>p.code===code&&p.id!==affiliate.id))fail('That code is already in use.');affiliate.couponCode=code;
    }
    if(affiliate.couponCode){a.promos=a.promos.filter((p:Row)=>p.id!==affiliate.id);a.promos.push({id:affiliate.id,code:affiliate.couponCode,discountPercent:10,active:affiliate.status==='approved',label:'Partner offer',redemptionCount:0,createdAt:now(),showInAnnouncementBar:false});}
   }
   commit(data);return response({ok:true});
  }
  return response({error:'This operation is not available in the local demo.'},404);
 }catch(error){return response({error:error instanceof Error?error.message:'Unable to save local change.'},400);}
}
