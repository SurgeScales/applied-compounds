import {products,baseProductDetails,ProductDetails} from './catalog';
export const basePrices:Record<string,number>=Object.fromEntries(products.flatMap(p=>p.variants.map(v=>[`${p.id}|${v.size}`,v.price])));
let activeCoupons:Record<string,number>={APPLIED10:10};
export function couponPercent(code:string){return activeCoupons[code]??0;}
export const slugFromName=(name:string)=>name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,96).replace(/-+$/,'');
export function applyDemoSettings(data:{admin?:{productDetails?:Record<string,ProductDetails>;prices?:Record<string,number>;promos?:{code:string;active:boolean;discountPercent:number}[]}}){
 const prices=data.admin?.prices??{};
 for(const p of products){const detail=data.admin?.productDetails?.[p.id]??baseProductDetails[p.id];p.name=detail.name;p.slug=detail.slug;p.aliases=[...detail.aliases];}
 for(const p of products)for(const v of p.variants){const k=`${p.id}|${v.size}`;v.price=prices[k]??basePrices[k];}
 activeCoupons=data.admin?.promos?Object.fromEntries(data.admin.promos.filter(p=>p.active).map(p=>[p.code,p.discountPercent])):{APPLIED10:10};
}
