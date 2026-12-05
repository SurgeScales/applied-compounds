import { Product, products } from './catalog';
export type Line = { id: string; size: string; quantity: number; gift?: boolean };
export type StockOverrides = Record<string, number>;
export const keyOf = (line: Pick<Line,'id'|'size'|'gift'>) => `${line.id}|${line.size}|${line.gift ? 'gift' : 'paid'}`;
export const stockKey = (id:string,size:string) => `${id}|${size}`;
export const thresholds = [20000,35000,50000];
export function entitlement(subtotal:number) { return Number.isFinite(subtotal) ? thresholds.filter(n=>subtotal>=n).length : 0; }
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
export function pricing(lines:Line[],list:Product[]=products) {
  const subtotal=listSubtotal(lines,list);
  const merchandise=subtotal;
  const shipping=subtotal===0||subtotal>=15000?0:995;
  return {subtotal,merchandise,shipping,total:merchandise+shipping,earned:entitlement(subtotal),selected:lines.filter(l=>l.gift).reduce((n,l)=>n+l.quantity,0)};
}
