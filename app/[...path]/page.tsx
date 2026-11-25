import Site from '@/components/Site';
import { routes,findProductBySlug } from '@/lib/catalog';
export const dynamicParams=false;
export function generateStaticParams(){return routes.map(route=>({path:route.split('/')}));}
export async function generateMetadata({params}:{params:Promise<{path:string[]}>}){const {path}=await params;const product=path[0]==='products'?findProductBySlug(path[1]??''):undefined;return {title:product?product.name+' — Reference Material':path.at(-1)!.replaceAll('-',' '),...(product?{alternates:{canonical:'/products/'+product.slug+'/'}}:{})};}
export default async function Page({params}:{params:Promise<{path:string[]}>}){const {path}=await params;return <Site route={path.join('/')}/>;}
