'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { applyDemoSettings } from './demo-settings';
import type { CoaSummary } from './coa-types';
import { brand } from '@/config/brand';
import type { PaymentMethod } from './payment-methods';
import type { PaymentSettings } from './payment-settings';
import { getProduct } from './catalog';
import { Line, StockOverrides, keyOf, normalizeCart, pricing, stockKey, stockOf, variantOf } from './commerce';
export type Profile = { name:string; email:string };
export type Address = { name:string; line:string; city:string; region:string; zip:string; country:string };
export type Order = { number:string; date:string; email:string; total:number; shipping?:number; paymentMethod?:PaymentMethod; lines:(Line & { name:string; price:number })[]; address:Address };
export type Request = { id:string; kind:string; subject:string; email:string; date:string };
export type AdminPromo = { id?:string; code:string; active:boolean; discountPercent:number; showInAnnouncementBar?:boolean; redemptionCount?:number; label?:string; createdAt?:string };
export type AffiliateOrder = { id:string; orderId:string; affiliateId:string; commissionAmountCents:number; status:string; createdAt:string };
export type LiveOrder = { orderNumber:string; status:string; paymentLink:string|null; total?:number };
type Data = { admin?:{paymentSettings?:PaymentSettings;productDetails?:Record<string,import('./catalog').ProductDetails>;prices?:Record<string,number>;promos?:AdminPromo[];coas?:CoaSummary[];affiliates?:Record<string,any>[];affiliateOrders?:AffiliateOrder[]}; cart:Line[]; saved:string[]; user:Profile|null; address:Address|null; orders:Order[]; requests:Request[]; stock:StockOverrides; subscribed:boolean; affiliate:boolean; affiliateOrg?:string; liveOrder?:LiveOrder|null };
const empty:Data={cart:[],saved:[],user:null,address:null,orders:[],requests:[],stock:{},subscribed:false,affiliate:false,liveOrder:null};
type Context = { data:Data; ready:boolean; storageWarning:boolean; cartOpen:boolean; setCartOpen:(v:boolean)=>void; toast:string; notify:(s:string)=>void; patch:(d:Partial<Data>)=>void; add:(lines:Line[],open?:boolean)=>void; quantity:(line:Line,qty:number)=>void; toggleSaved:(id:string)=>void; setStock:(id:string,size:string,stock:number)=>void; order:(profile:Profile,address:Address,paymentMethod?:PaymentMethod)=>string|null; request:(kind:string,subject:string,email:string)=>void; reset:()=>void };
const Store=createContext<Context|null>(null);
export function StoreProvider({children}:{children:ReactNode}) {
  const [data,setData]=useState<Data>(empty),[ready,setReady]=useState(false),[cartOpen,setCartOpen]=useState(false),[toast,setToast]=useState(''),[storageWarning,setStorageWarning]=useState(false);
  useEffect(()=>{try{const raw=localStorage.getItem(brand.storageKey);if(raw){const parsed=JSON.parse(raw);applyDemoSettings(parsed);const stock=parsed.stock&&typeof parsed.stock==='object'?parsed.stock:{};setData({...empty,...parsed,stock,cart:normalizeCart(Array.isArray(parsed.cart)?parsed.cart:[],stock),saved:Array.isArray(parsed.saved)?parsed.saved.filter((id:string)=>!!getProduct(id)):[],orders:Array.isArray(parsed.orders)?parsed.orders:[],requests:Array.isArray(parsed.requests)?parsed.requests:[]});}}catch{setStorageWarning(true);}setReady(true);},[]);
  useEffect(()=>{const reload=()=>{try{const parsed=JSON.parse(localStorage.getItem(brand.storageKey)||'{}');applyDemoSettings(parsed);const stock=parsed.stock??{};setData({...empty,...parsed,stock,cart:normalizeCart(parsed.cart??[],stock)});}catch{setStorageWarning(true);}};const external=(event:StorageEvent)=>{if(event.key===brand.storageKey)reload();};window.addEventListener('applied-compounds-data-changed',reload);window.addEventListener('storage',external);return()=>{window.removeEventListener('applied-compounds-data-changed',reload);window.removeEventListener('storage',external);};},[]);
  useEffect(()=>{if(!ready)return;try{localStorage.setItem(brand.storageKey,JSON.stringify(data));}catch{setStorageWarning(true);}},[data,ready]);
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),4000);return()=>clearTimeout(timer);},[toast]);
  const patch=(value:Partial<Data>)=>setData(d=>({...d,...value}));
  const add=(lines:Line[],open=true)=>{setData(d=>({...d,cart:normalizeCart([...d.cart,...lines],d.stock)}));if(open)setCartOpen(true);else setToast('Selection updated.');};
  const quantity=(line:Line,qty:number)=>setData(d=>({...d,cart:normalizeCart(d.cart.map(l=>keyOf(l)===keyOf(line)?{...l,quantity:qty}:l),d.stock)}));
  const toggleSaved=(id:string)=>setData(d=>({...d,saved:d.saved.includes(id)?d.saved.filter(s=>s!==id):[...d.saved,id]}));
  const setStock=(id:string,size:string,amount:number)=>setData(d=>{const stock={...d.stock,[stockKey(id,size)]:Math.max(0,Math.min(999,Math.floor(amount)||0))};return {...d,stock,cart:normalizeCart(d.cart,stock)};});
  const order=(profile:Profile,address:Address,paymentMethod:PaymentMethod='ach')=>{
    const lines=normalizeCart(data.cart,data.stock);if(!lines.some(l=>!l.gift))return null;
    if(JSON.stringify(lines)!==JSON.stringify(data.cart)){patch({cart:lines});setToast('Availability changed. Please review your cart.');return null;}
    const number='AC-'+Date.now().toString(36).toUpperCase();
    const totals=pricing(lines);
    const result:Order={number,date:new Date().toISOString(),email:profile.email,total:totals.total,shipping:totals.shipping,paymentMethod,address,lines:lines.map(l=>({...l,name:getProduct(l.id)!.name,price:l.gift?0:variantOf(l)!.price}))};
    setData(d=>{
      const stock={...d.stock};for(const l of lines)stock[stockKey(l.id,l.size)]=Math.max(0,stockOf(l.id,l.size,stock)-l.quantity);
      return {...d,orders:[result,...d.orders],cart:[],stock,address};
    });setCartOpen(false);return number;
  };
  const request=(kind:string,subject:string,email:string)=>setData(d=>({...d,requests:[{id:crypto.randomUUID(),kind,subject,email,date:new Date().toISOString()},...d.requests]}));
  return <Store.Provider value={{data,ready,storageWarning,cartOpen,setCartOpen,toast,notify:setToast,patch,add,quantity,toggleSaved,setStock,order,request,reset:()=>{applyDemoSettings({});setData(empty);setToast('Local demo data cleared.');}}}>{children}<div className="toast" data-visible={toast ? '' : undefined} role="status" aria-live="polite">{toast}</div></Store.Provider>;
}
export function useStore(){const store=useContext(Store);if(!store)throw new Error('StoreProvider missing');return store;}
