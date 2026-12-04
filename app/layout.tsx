import {brand} from '@/config/brand';
import type { Metadata, Viewport } from 'next';
import { StoreProvider } from '@/lib/store';
import { PasswordGate } from '@/components/PasswordGate';
import { RuoGate } from '@/components/RuoGate';
import './globals.css';
import './premium.css';
import './editorial.css';
import './relayout.css';
export const metadata:Metadata={metadataBase:new URL('https://'+brand.domain),title:{default:'Applied Compounds — A new perspective on research',template:'%s | Applied Compounds'},description:'Explore the Applied Compounds collection of reference materials for qualified in-vitro research.',robots:{index:false,follow:false},icons:{icon:'/icon.svg'}};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#fbfaf7'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><head><link rel="preload" href="/fonts/manrope-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/></head><body><PasswordGate><StoreProvider><RuoGate>{children}</RuoGate></StoreProvider></PasswordGate></body></html>;}
