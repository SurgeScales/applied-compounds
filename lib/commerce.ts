import { Product, products } from './catalog';
import { couponPercent } from './demo-settings';
export type Line = { id: string; size: string; quantity: number; gift?: boolean };
export type StockOverrides = Record<string, number>;
export const keyOf = (line: Pick<Line,'id'|'size'|'gift'>) => `${line.id}|${line.size}|${line.gift ? 'gift' : 'paid'}`;
export const stockKey = (id:string,size:string) => `${id}|${size}`;
export const thresholds = [20000,35000,50000];
export function entitlement(subtotal:number) { return Number.isFinite(subtotal) ? thresholds.filter(n=>subtotal>=n).length : 0; }
export const tierPercent = (qty:number) => qty>=3 ? 6 : qty>=2 ? 4 : 0;
export function variantOf(line:Pick<Line,'id'|'size'>, list:Product[]=products) { return list.find(p=>p.id===line.id)?.variants.find(v=>v.size===line.size); }
export function stockOf(id:string,size:string,overrides:StockOverrides={},list:Product[]=products) { return Math.max(0,Math.floor(overrides[stockKey(id,size)] ?? variantOf({id,size},list)?.stock ?? 0)); }
export function listSubtotal(lines:Line[],list:Product[]=products) { return lines.reduce((sum,l)=>sum+(l.gift?0:(variantOf(l,list)?.price??0)*l.quantity),0); }
/** Shared reducer boundary: validate fixtures/storage, prioritize paid stock, cap gifts to earned tiers. */
export function normalizeCart(input:Line[],stock:StockOverrides={},list:Product[]=products):Line[] {
  const merged=new Map<string,Line>();
  for (const l of input) {
    if(!l||typeof l.id!=='string'||typeof l.size!=='string'||!Number.isFinite(l.quantity)) continue;
    const p=list.find(p=>p.id===l.id); if(!p||!variantOf(l,list)|| (l.gift&&!p.eligible))continue;
    const qty=Math.max(0,Math.floor(l.quantity)); if(!qty)continue;
    const key=keyOf(l); const prev=merged.get(key); merged.set(key,{id:l.id,size:l.size,quantity:Math.min(99,qty+(prev?.quantity??0)),...(l.gift?{gift:true}:{})});
  }
  const used:Record<string,number>={}; const paid:Line[]=[];
  for(const l of merged.values()) { if(l.gift)continue; const k=stockKey(l.id,l.size); const q=Math.min(l.quantity,stockOf(l.id,l.size,stock,list)); if(q){paid.push({...l,quantity:q});used[k]=q;} }
  let slots=entitlement(listSubtotal(paid,list)); const gifts:Line[]=[];
  for(const l of merged.values()) { if(!l.gift)continue; const k=stockKey(l.id,l.size); const q=Math.min(l.quantity,slots,Math.max(0,stockOf(l.id,l.size,stock,list)-(used[k]??0)));if(q){gifts.push({...l,quantity:q});slots-=q;used[k]=(used[k]??0)+q;} }
  return [...paid,...gifts];
}
export function shippingProtection(orderTotal:number,enabled=false) { return enabled && orderTotal>0 ? 699+Math.round(orderTotal*0.05) : 0; }
export function pricing(lines:Line[],coupon='',list:Product[]=products,protectionEnabled=false) {
  const subtotal=listSubtotal(lines,list);
  const spendTier=subtotal>=30000;
  const volume=lines.reduce((sum,l)=>sum+(l.gift?0:Math.round((variantOf(l,list)?.price??0)*l.quantity*tierPercent(l.quantity)/100)),0);
  const discount=spendTier?Math.round(subtotal*.1):volume;
  const bac=lines.some(l=>!l.gift&&l.id!=='bac-water')?lines.filter(l=>l.id==='bac-water'&&!l.gift).reduce((sum,l)=>sum+Math.round((variantOf(l,list)?.price??0)*l.quantity*.5),0):0;
  const base=Math.max(0,subtotal-discount-bac);
  const couponDiscount=Math.round(base*couponPercent(coupon)/100);
  const merchandise=base-couponDiscount;
  const shipping=subtotal===0||subtotal>=15000?0:995;
  const beforeProtection=merchandise+shipping;
  const protection=shippingProtection(beforeProtection,protectionEnabled);
  return {subtotal,discount,spendTier,bac,couponDiscount,merchandise,shipping,beforeProtection,protection,total:beforeProtection+protection,earned:entitlement(subtotal),selected:lines.filter(l=>l.gift).reduce((n,l)=>n+l.quantity,0)};
}
