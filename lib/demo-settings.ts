import {products,baseProductDetails,ProductDetails,Product,syncCustomCatalog,effectiveHiddenIds} from './catalog';
export const basePrices:Record<string,number>=Object.fromEntries(products.flatMap(p=>p.variants.map(v=>[`${p.id}|${v.size}`,v.price])));
let activeCoupons:Record<string,number>={APPLIED10:10};
/** Share of each order's post-discount merchandise total paid out as affiliate commission. */
export const AFFILIATE_COMMISSION_RATE=0.15;
export function couponPercent(code:string){return activeCoupons[code]??0;}
export const slugFromName=(name:string)=>name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,96).replace(/-+$/,'');
export function applyDemoSettings(data:{admin?:{productDetails?:Record<string,ProductDetails>;prices?:Record<string,number>;promos?:{code:string;active:boolean;discountPercent:number}[];customProducts?:Product[];hiddenProducts?:string[];shownProducts?:string[]}}){
 syncCustomCatalog(data.admin?.customProducts,effectiveHiddenIds(data.admin));
 for(const p of products)for(const v of p.variants){const k=`${p.id}|${v.size}`;if(basePrices[k]===undefined)basePrices[k]=v.price;}
 const prices=data.admin?.prices??{};
 for(const p of products){const detail=data.admin?.productDetails?.[p.id]??baseProductDetails[p.id]??{name:p.name,slug:p.slug!,aliases:p.aliases??[]};p.name=detail.name;p.slug=detail.slug;p.aliases=[...detail.aliases];}
 for(const p of products)for(const v of p.variants){const k=`${p.id}|${v.size}`;v.price=prices[k]??basePrices[k]??v.price;}
 activeCoupons=data.admin?.promos?Object.fromEntries(data.admin.promos.filter(p=>p.active).map(p=>[p.code,p.discountPercent])):{APPLIED10:10};
}
