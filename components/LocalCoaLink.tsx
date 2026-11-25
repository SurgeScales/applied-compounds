'use client';
import {FileText,ArrowUpRight} from 'lucide-react';
import {useStore} from '@/lib/store';
export function LocalCoaLink({id,onRequest}:{id:string;onRequest:()=>void}){
 const {data}=useStore(),coa=data.admin?.coas?.find(c=>c.productSlug===id&&c.isCurrent);
 return coa?<a className="text-link" href={coa.downloadUrl} download={`${coa.coaNumber.replace(/[^a-z0-9_-]/gi,'-')}.pdf`} title={`Local PDF · Lot ${coa.lotNumber}`}><FileText size={17}/> View COA <ArrowUpRight size={15}/></a>:<button className="text-link" onClick={onRequest}><FileText size={17}/> Request COA <ArrowUpRight size={15}/></button>;
}
