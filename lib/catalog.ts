import seed from './catalog-seed.json';
import published from '@/config/catalog-overrides.json';
import { pairings } from './pairings';
export type Variant = { size: string; price: number; stock: number };
export type Product = { id: string; slug?:string; aliases?:string[]; name: string; category: string; description: string; researchFocus?: string; variants: Variant[]; image: string; imageSize: string | null; eligible: boolean; code: string; addon?: boolean };
export const products: Product[] = seed.map(p => ({...p}));
const ghk = products.find(p => p.id.startsWith('ghk-cu'))!;
ghk.image = '/images/ghk-cu.webp'; ghk.imageSize = '50mg';
if (!ghk.variants.some(v=>v.size === '50mg')) ghk.variants.unshift({size:'50mg',price:3999,stock:20});
const mots = products.find(p=>p.id.startsWith('mots-c'))!;
mots.image = '/images/mots-c.webp'; mots.imageSize = '10mg';
const blend = products.find(p=>p.id === 'bpc-157-tb-500-research-blend')!;
blend.name = 'BPC-157 + TB-500'; blend.image='/images/bpc-tb.webp'; blend.imageSize='5/5mg';
if (!blend.variants.some(v=>v.size==='5/5mg')) blend.variants.unshift({size:'5/5mg',price:7499,stock:22});
products.push({id:'tesamorelin-ipamorelin',name:'Tesamorelin + Ipamorelin',category:'Blends',description:'Research peptide studied for blended growth hormone secretagogue, growth hormone release, body composition, and visceral fat pathways.',researchFocus:'Growth hormone & body-composition research',variants:[{size:'6/2mg',price:8999,stock:16},{size:'12/4mg',price:14999,stock:0}],image:'/images/tesa-ipa.webp',imageSize:'6/2mg',eligible:true,code:'AC-034'});
/** Every catalog product has its own labelled vial photo at /images/products/<id>.webp. The photos show no vial size. */
for(const product of products){product.image='/images/products/'+product.id+'.webp';product.imageSize=null;}
/** BAC Water is an accessory, not a reference material, and has no labelled vial photo — keep the generic placeholder. Pushed after the photo loop so it isn't overwritten. */
products.push({id:'bac-water',name:'BAC Water',category:'Laboratory essentials',description:'Optional laboratory accessory. Follow the accompanying documentation for appropriate research handling.',variants:[{size:'10mL',price:1899,stock:50}],image:'/images/reference-vial.webp',imageSize:null,eligible:false,code:'AC-035',addon:true});
products.find(p=>p.id==='retatrutide-reference-material')!.description='Triple-agonist GLP-1 research peptide studied for metabolic, appetite-regulation, and glycemic-control pathways.';
products.find(p=>p.id==='tirzepatide-reference-material')!.description='Dual GIP/GLP-1 receptor agonist studied for metabolic and glycemic-control research.';
products.find(p=>p.id==='bpc-157-ghk-cu-tb-500-research-blend')!.description='BPC-157, GHK-Cu and TB-500 research blend studied for skin, collagen, and connective-tissue pathways.';
products.find(p=>p.id==='bpc-157-tb-500-kpv-research-blend')!.description='BPC-157, TB-500, KPV and GHK-Cu research blend studied for gut, skin, and anti-inflammatory pathways.';
/** Product ids delisted for every visitor (published in config/catalog-overrides.json). Hidden products keep their stock, prices, orders and admin rows. */
export const publishedHiddenIds:string[]=[...((published as {hidden?:string[]}).hidden??[])];
let hiddenSet=new Set<string>(publishedHiddenIds);
export const isHiddenProduct=(id:string)=>hiddenSet.has(id);
/** Hidden ids after this browser's admin changes: published list, plus local hides, minus local unhides. */
export function effectiveHiddenIds(local:{hiddenProducts?:string[];shownProducts?:string[]}={}){const shown=new Set(local.shownProducts??[]);return [...new Set([...publishedHiddenIds,...(local.hiddenProducts??[])])].filter(id=>!shown.has(id));}
export const catalog = products.filter(p=>!p.addon&&!hiddenSet.has(p.id));
let injectedCustomIds=new Set<string>();
/** Keeps `products`/`catalog` in sync with browser-admin-added products and hidden (delisted) ids. Mutates in place so existing imports see the change. */
export function syncCustomCatalog(customProducts:Product[]=[],hiddenIds:string[]=[]){
 for(const id of injectedCustomIds){if(!customProducts.some(p=>p.id===id)){const i=products.findIndex(p=>p.id===id);if(i>=0)products.splice(i,1);}}
 injectedCustomIds=new Set(customProducts.map(p=>p.id));
 for(const cp of customProducts){const i=products.findIndex(p=>p.id===cp.id);if(i>=0)products[i]=cp;else products.push(cp);}
 hiddenSet=new Set(hiddenIds);
 catalog.length=0;catalog.push(...products.filter(p=>!p.addon&&!hiddenSet.has(p.id)));
 refreshFeatured();
}
export const featuredIds = ['tirzepatide-reference-material','bpc-157-ghk-cu-tb-500-research-blend','bpc-157-tb-500-kpv-research-blend','nad-plus-reference-material','cjc-1295-ipamorelin-blend-reference-material','tb-500-reference-material',ghk.id,'retatrutide-reference-material','bpc-157-analytical-reference-standard','semaglutide-reference-material'];
/** Up to six featured materials: listed priorities first, skipping hidden ones, then other listed materials. */
export const featured:Product[] = [];
function refreshFeatured(){const picks=featuredIds.map(id=>catalog.find(p=>p.id===id)).filter((p):p is Product=>!!p);for(const p of catalog)if(picks.length<6&&!picks.includes(p))picks.push(p);featured.length=0;featured.push(...picks.slice(0,6));}
refreshFeatured();
export const featuredRank=(id:string)=>{const index=featuredIds.indexOf(id);return index<0?999:index;};
/** Sum of every mg quantity in a size string ("5/5mg" -> 10). Returns null for sizes with no mg component (pre-made mL solutions). */
const totalMg=(size:string):number|null=>{if(/ml/i.test(size))return null;const nums=size.match(/[\d.]+/g);if(!nums)return null;const sum=nums.reduce((n,v)=>n+parseFloat(v),0);return sum>0?sum:null;};
/** Recommended reconstitution volume: 1mL per 10mg, capped at 2mL once total content exceeds 20mg. Null means the vial is already supplied as a solution. */
export const reconstitutionVolume=(size:string):string|null=>{const mg=totalMg(size);if(mg==null)return null;const ml=mg>20?2:Math.round(mg/10*10)/10;return `${ml}mL bacteriostatic or sterile water`;};
export type ProductDetails={name:string;slug:string;aliases:string[]};
export const publishedCatalog=published as {products:Record<string,ProductDetails>;prices:Record<string,number>};
for(const p of products){const detail=publishedCatalog.products[p.id];p.slug=detail?.slug||p.id;p.aliases=detail?.aliases??[];if(detail?.name)p.name=detail.name;for(const v of p.variants){const price=publishedCatalog.prices[`${p.id}|${v.size}`];if(Number.isInteger(price)&&price>0)v.price=price;}}
export const baseProductDetails:Record<string,ProductDetails>=Object.fromEntries(products.map(p=>[p.id,{name:p.name,slug:p.slug!,aliases:[...(p.aliases??[])]}]));
export const getProduct = (id:string) => products.find(p=>p.id===id);
export const findProductBySlug=(slug:string)=>products.find(p=>p.slug===slug||p.id===slug||p.aliases?.includes(slug));
export const productPath=(p:Product)=>'/products/'+(p.slug||p.id);
export const firstAvailable = (p:Product) => p.variants.find(v=>v.stock>0) ?? p.variants[0];
export const formatMoney = (cents:number) => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
const curatedBundles = [
  {id:'reference-duo',name:'The reference duo',description:'GHK-Cu and BPC-157 + TB-500, together in one collection.',items:[{id:ghk.id,size:'50mg'},{id:blend.id,size:'5/5mg'}]},
  {id:'discovery-set',name:'The discovery set',description:'MOTS-C and Tesamorelin + Ipamorelin, selected in one step.',items:[{id:mots.id,size:'10mg'},{id:'tesamorelin-ipamorelin',size:'6/2mg'}]},
  {id:'laboratory-trio',name:'The laboratory trio',description:'Three reference materials for your collection.',items:[{id:ghk.id,size:'50mg'},{id:mots.id,size:'10mg'},{id:blend.id,size:'5/5mg'}]},
];
const slugify=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const pairKey=(a:string,b:string)=>[a,b].sort().join('|');
const curatedPairs=new Set(curatedBundles.filter(b=>b.items.length===2).map(b=>pairKey(b.items[0].id,b.items[1].id)));
/** One bundle per commonly-paired compound relationship in `pairings`, skipping any pair a curated collection above already covers. */
const seenPairs=new Set<string>();
const pairedBundles=Object.entries(pairings).flatMap(([id,pair])=>{
  const key=pairKey(id,pair.with);
  if(seenPairs.has(key)||curatedPairs.has(key))return [];
  seenPairs.add(key);
  const a=products.find(p=>p.id===id),b=products.find(p=>p.id===pair.with);
  if(!a||!b)return [];
  const joiner=a.name.includes('+')||b.name.includes('+')?' and ':' + ';
  return [{id:slugify(a.name)+'-'+slugify(b.name),name:`${a.name}${joiner}${b.name}`,description:`${a.name} and ${b.name}. ${pair.note}`,items:[{id:a.id,size:firstAvailable(a).size},{id:b.id,size:firstAvailable(b).size}]}];
});
export const bundles = [...curatedBundles,...pairedBundles];
/** Collections whose materials are all currently listed. */
export const visibleBundles=()=>bundles.filter(b=>b.items.every(item=>!hiddenSet.has(item.id)&&products.some(p=>p.id===item.id)));
export const routes = [...new Set(['products','shop','bundles','documentation','research','quality','shipping-payment','faq','about','contact','cart','checkout','order-confirmation','login','register','forgot-password','reset-password','verify-email','account','account/orders','account/addresses','account/certificates','account/settings','account/affiliate','affiliate-program','newsletter/unsubscribe','newsletter/resubscribe','legal/privacy','legal/terms','legal/returns','legal/shipping','legal/disclaimer','legal/research-use','studio',...products.flatMap(p=>[p.id,p.slug!,...(p.aliases??[])].map(slug=>'products/'+slug)),...bundles.map(b=>'bundles/'+b.id)])];
