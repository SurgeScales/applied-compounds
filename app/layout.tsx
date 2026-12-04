import {brand} from '@/config/brand';
import type { Metadata, Viewport } from 'next';
import { Space_Grotesk, Inter } from 'next/font/google';
import { StoreProvider } from '@/lib/store';
import { PasswordGate } from '@/components/PasswordGate';
import { RuoGate } from '@/components/RuoGate';
import './globals.css';
import './premium.css';
import './editorial.css';
import './relayout.css';
const spaceGrotesk=Space_Grotesk({subsets:['latin'],weight:['500','600','700'],variable:'--font-display',display:'swap'});
const inter=Inter({subsets:['latin'],weight:['400','500','600','700'],variable:'--font-sans',display:'swap'});
export const metadata:Metadata={metadataBase:new URL('https://'+brand.domain),title:{default:'Applied Compounds — A new perspective on research',template:'%s | Applied Compounds'},description:'Explore the Applied Compounds collection of reference materials for qualified in-vitro research.',robots:{index:true,follow:true},icons:{icon:'/icon.svg'}};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#fbfaf7'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable}`}><body><PasswordGate><StoreProvider><RuoGate>{children}</RuoGate></StoreProvider></PasswordGate></body></html>;}
