'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useStore} from '@/lib/store';
import {findProductBySlug} from '@/lib/catalog';
import Site from './Site';

// Local admin aliases are not known at static build time. Published aliases are
// generated normally after exporting config/catalog-overrides.json and rebuilding.
export default function ProductRouteFallback(){
 const {ready}=useStore(),[slug,setSlug]=useState<string|null>(null);
 useEffect(()=>{const match=window.location.pathname.match(/^\/products\/([^/]+)\/?$/);try{setSlug(match?decodeURIComponent(match[1]):'');}catch{setSlug('');}},[]);
 const product=slug?findProductBySlug(slug):undefined;
 if(!ready||slug===null)return <main className="container page-space"><p role="status">Loading the material…</p></main>;
 if(product)return <Site key={product.id} route={'products/'+product.id}/>;
 return <main className="container empty page-space"><p className="eyebrow">404 / PAGE NOT FOUND</p><h1>Let’s get you back.</h1><p>That page isn’t in the Applied Compounds collection.</p><Link className="button" href="/products">Explore the catalog</Link></main>;
}
