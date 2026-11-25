'use client';
import Link from 'next/link';
import {ComponentProps,useState} from 'react';
import {Product,productPath,routes} from '@/lib/catalog';
import {ProductQuickView} from './ProductQuickView';

// Use normal navigation for unpublished browser-only aliases. Compiled routes
// retain Next's client navigation; local aliases resolve through the preview fallback.
// Materials added in this browser session have no static page at all (this is a static
// export; a real route needs "Export catalog changes" + a rebuild) — open a quick view instead.
export function ProductLink({product,...props}:Omit<ComponentProps<typeof Link>,'href'>&{product:Product}){
 const href=productPath(product);
 const [open,setOpen]=useState(false);
 if(routes.includes(href.slice(1)))return <Link {...props} href={href}/>;
 if(product.id.startsWith('custom-')){
  return <>
   <a {...props as ComponentProps<'a'>} href={href} onClick={e=>{e.preventDefault();setOpen(true);}}/>
   {open&&<ProductQuickView product={product} onClose={()=>setOpen(false)}/>}
  </>;
 }
 return <a {...props as ComponentProps<'a'>} href={href}/>;
}
