'use client';
import {useEffect,useState} from 'react';
import {ArrowUpRight,Save} from 'lucide-react';
import {adminDemoRequest} from '@/lib/admin-demo';
import {slugFromName} from '@/lib/demo-settings';

type Details={id:string;name:string;urlSlug:string};
export function ProductIdentityEditor({id,name,urlSlug,onSaved}:{id:string;name:string;urlSlug:string;onSaved:(value:Details)=>void}){
 const [draftName,setName]=useState(name),[draftSlug,setSlug]=useState(urlSlug),[autoSlug,setAutoSlug]=useState(true),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(false);
 useEffect(()=>{setName(name);setSlug(urlSlug);},[name,urlSlug]);
 const changed=draftName!==name||draftSlug!==urlSlug;
 return <form className="admin-product-identity" onSubmit={async e=>{e.preventDefault();setBusy(true);setMessage('');const res=await adminDemoRequest('/api/admin/catalog-details',{method:'PATCH',body:JSON.stringify({id,name:draftName,urlSlug:draftSlug})});const result=await res.json();setBusy(false);setError(!res.ok);if(!res.ok){setMessage(result.error||'Unable to save product details.');return;}onSaved(result.product);setMessage('Name and URL saved in this preview. Earlier URLs still open this product.');}}>
  <div className="admin-identity-fields"><label>Product name<input aria-label={`Product name for ${id}`} value={draftName} required maxLength={120} onChange={e=>{setName(e.target.value);if(autoSlug)setSlug(slugFromName(e.target.value));setMessage('');}}/></label><label>Website URL<div className="admin-slug-input"><span>/products/</span><input aria-label={`Website slug for ${id}`} value={draftSlug} required maxLength={96} pattern="[a-z0-9]+(-[a-z0-9]+)*" onChange={e=>{setSlug(e.target.value);setAutoSlug(false);setMessage('');}}/></div></label></div>
  <div className="admin-identity-actions"><label><input type="checkbox" checked={autoSlug} onChange={e=>{setAutoSlug(e.target.checked);if(e.target.checked)setSlug(slugFromName(draftName));}}/> Match URL to product name</label><a href={'/products/'+urlSlug+'/'} target="_blank" rel="noreferrer">View product <ArrowUpRight size={14}/></a><button disabled={!changed||busy}><Save size={14}/>{busy?'Saving…':'Save name & URL'}</button></div>
  {message&&<p role={error?'alert':'status'} className={error?'identity-error':'identity-success'}>{message}</p>}
 </form>;
}

export function ExportCatalogChanges(){const [message,setMessage]=useState('');return <div className="admin-catalog-export"><div><strong>Ready to publish these changes?</strong><p>Admin edits are local to this browser. Export the catalog file, replace <code>config/catalog-overrides.json</code>, and rebuild to publish names, URLs, prices, and hidden or unhidden materials to everyone.</p></div><button onClick={async()=>{const res=await adminDemoRequest('/api/admin/catalog-export');const data=await res.json();if(!res.ok){setMessage(data.error||'Export failed.');return;}const url=URL.createObjectURL(new Blob([JSON.stringify(data.catalog,null,2)+'\n'],{type:'application/json'}));const anchor=document.createElement('a');anchor.href=url;anchor.download='catalog-overrides.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage('Catalog file downloaded. Replace the matching config file and rebuild your site.');}}>Export catalog changes <ArrowUpRight size={15}/></button>{message&&<p role="status">{message}</p>}</div>;}
