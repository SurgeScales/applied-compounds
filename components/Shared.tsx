'use client';
import Link from 'next/link';
import { useEffect,useId,useRef,useState,ReactNode } from 'react';
import { ArrowUpRight,Minus,Plus,X,FlaskConical,FileText,Check } from 'lucide-react';
export function Mark(){return <svg viewBox="0 0 100 100" aria-hidden="true"><path fillRule="evenodd" clipRule="evenodd" d="M50 14 L79 84 L63 84 L50 52 L37 84 L21 84 Z M50 57 L56 71 L44 71 Z" fill="#B87333"/></svg>;}
export function Logo(){return <Link href="/" className="brand" aria-label="Applied Compounds home"><span className="brand-mark"><Mark/></span><span className="brand-word">Applied<span> Compounds</span></span></Link>;}
export function ButtonLink({href,children,secondary=false}:{href:string;children:ReactNode;secondary?:boolean}){return <Link href={href} className={`button ${secondary?'secondary':''}`}>{children}<ArrowUpRight size={18}/></Link>;}
export function Modal({title,children,onClose,wide=false,drawer=false}:{title:string;children:ReactNode;onClose:()=>void;wide?:boolean;drawer?:boolean}){
  const ref=useRef<HTMLDialogElement>(null),id=useId(),[closing,setClosing]=useState(false);
  useEffect(()=>{const el=ref.current;el?.showModal();const previous=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=previous;};},[]);
  function requestClose(){
    const el=ref.current;
    if(!el||closing)return;
    setClosing(true);
    let finished=false;
    const finish=()=>{if(finished)return;finished=true;el.close();onClose();};
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
    el.addEventListener('transitionend',finish,{once:true});
    setTimeout(finish,460);
  }
  return <dialog ref={ref} aria-labelledby={id} className={`modal ${wide?'wide':''} ${drawer?'drawer':''} ${closing?'closing':''}`} onCancel={e=>{e.preventDefault();requestClose();}} onClick={e=>{if(e.target===ref.current)requestClose();}}><div className="modal-shell"><div className="modal-head"><h2 id={id}>{title}</h2><button className="icon-button" aria-label={`Close ${title}`} onClick={requestClose}><X size={21}/></button></div>{children}</div></dialog>;
}
export function Quantity({value,onChange,max=99,label='Quantity'}:{value:number;onChange:(v:number)=>void;max?:number;label?:string}){return <div className="quantity" role="group" aria-label={label}><button aria-label={`Decrease ${label}`} disabled={value<=1} onClick={()=>onChange(value-1)}><Minus size={14}/></button><output aria-label={label}>{value}</output><button aria-label={`Increase ${label}`} disabled={value>=max} onClick={()=>onChange(value+1)}><Plus size={14}/></button></div>;}
export function SectionHeading({number,title,text,href,linkText='Explore all'}:{number:string;title:string;text?:string;href?:string;linkText?:string}){return <div className="section-heading"><div><p className="eyebrow"><span>{number}</span> / APPLIED COMPOUNDS</p><h2>{title}</h2>{text&&<p>{text}</p>}</div>{href&&<Link className="text-link" href={href}>{linkText}<ArrowUpRight size={18}/></Link>}</div>;}
export function Empty({title,children}:{title:string;children?:ReactNode}){return <div className="empty"><FlaskConical size={32}/><h3>{title}</h3>{children}</div>;}
export function ResearchNote(){return <p className="research-note"><FlaskConical size={16}/> For in-vitro research only. Not for human or animal consumption.</p>;}
export function DocNote(){return <div className="notice"><FileText size={20}/><p><strong>Applied Compounds documentation</strong><br/>Certificates are provided per product and lot. View available local demo certificates, or request records for your material. These are demonstration records.</p></div>;}
export function Success({children}:{children:ReactNode}){return <div className="success" role="status"><Check size={18}/><div>{children}</div></div>;}
