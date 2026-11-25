'use client';
import Link from 'next/link';
import {ComponentProps} from 'react';
import {Product,productPath,routes} from '@/lib/catalog';

// Use normal navigation for unpublished browser-only aliases. Compiled routes
// retain Next's client navigation; local aliases resolve through the preview fallback.
export function ProductLink({product,...props}:Omit<ComponentProps<typeof Link>,'href'>&{product:Product}){
 const href=productPath(product);
 return routes.includes(href.slice(1))?<Link {...props} href={href}/>:<a {...props as ComponentProps<'a'>} href={href}/>;
}
