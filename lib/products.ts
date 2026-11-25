import { products,Product } from './catalog';
const legacy=(p:Product)=>({...p,slug:p.id,shortName:p.name,unitSizes:p.variants.map(v=>v.size),inventoryNames:[p.name]});
export const getStockTrackedProducts=()=>products.map(legacy);
export const getCatalogProducts=()=>products.filter(p=>!p.addon).map(legacy);
export const getProductBySlug=(id:string)=>{const p=products.find(p=>p.id===id);return p?legacy(p):undefined;};
