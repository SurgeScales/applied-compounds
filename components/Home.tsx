'use client';

import { useLayoutEffect,useRef,useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ArrowUpRight, Gift, Package, Search, ShieldCheck, UserRound } from 'lucide-react';
import { catalog, featured } from '@/lib/catalog';
import { ButtonLink, Mark } from './Shared';
import { ProductCard } from './Catalog';
import { BundleGrid, FAQ } from './Pages';
import { Reveal } from './Reveal';

const categories = ['Best sellers', 'Single compounds', 'Blends', 'Solutions'];

function SectionBreak() {
  return <Reveal className="section-break"><div className="section-break-inner">
    <svg className="section-break-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/></svg>
    <span className="section-break-mark"><Mark/></span>
  </div></Reveal>;
}

export function Home() {
  const router = useRouter();
  const [category, setCategory] = useState('Best sellers');
  const [query, setQuery] = useState('');
  const isBestSellers = category === 'Best sellers';
  const selection = isBestSellers ? featured : catalog.filter(p => p.category === category).slice(0, 4);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });
  useLayoutEffect(() => {
    const active = tabsRef.current?.querySelector('button[aria-pressed=true]') as HTMLElement | null;
    if (active) setIndicator({ left: active.offsetLeft, width: active.offsetWidth });
  }, [category]);

  return <div className="editorial-home">
    <section className="hero2">
      <div className="hero2-card">
        <img src="/images/priority-collection.webp" srcSet="/images/priority-collection-small.webp 800w, /images/priority-collection.webp 1600w" sizes="100vw" width="1600" height="1600" alt="GHK-Cu, AC-RT and AC-TRZ Applied Compounds Reference Materials with cobalt caps and matte white packaging" fetchPriority="high"/>
        <div className="hero2-copy">
          <p className="eyebrow"><span className="ed-index">01 /</span> THE APPLIED COMPOUNDS RESEARCH COLLECTION</p>
          <h1>Built for<br/><em>research.</em></h1>
          <div className="hero2-sub">
            <p className="ed-lead">Peptides and reference materials for in-vitro laboratory use. Explore the compound, choose your presentation, and find the details that matter.</p>
            <div className="hero2-actions"><ButtonLink href="/products">Shop research materials</ButtonLink><Link href="/documentation" className="text-link">Find a COA <ArrowUpRight size={17}/></Link></div>
          </div>
          <p className="hero2-note">FOR IN-VITRO LABORATORY RESEARCH ONLY</p>
        </div>
        <div className="hero2-caption"><span>APPLIED COMPOUNDS / MATERIAL STUDY 001</span><Link href="/bundles">Explore the collection <ArrowUpRight size={16}/></Link></div>
      </div>
      <div className="container">
        <div className="hero2-benefits">
          <Link href="/legal/shipping"><Package size={22}/><span><strong>Shipping, on us.</strong><small>On $150+ in materials</small></span><ArrowUpRight size={17}/></Link>
          <Link href="#research-rewards"><Gift size={22}/><span><strong>A little more discovery.</strong><small>Complimentary vials from $200</small></span><ArrowUpRight size={17}/></Link>
          <Link href="/products"><span className="ed-percent">%</span><span><strong>More vials. Better value.</strong><small>2 vials: 4% off · 3+ vials: 6% off</small></span><ArrowUpRight size={17}/></Link>
        </div>
      </div>
    </section>

    <section className="container ed-shop" id="explore-materials">
      <div className="ed-section-heading"><div><p className="eyebrow">{isBestSellers ? '02 / BEST SELLERS' : '02 / THE MATERIAL INDEX'}</p><h2>{isBestSellers ? 'Our best sellers.' : 'Find your next material.'}</h2></div><p>{isBestSellers ? <>Our top {featured.length} most-ordered research materials.<br/>Chosen by researchers, again and again.</> : <>{catalog.length} reference materials.<br/>Find the compound. Choose the size.</>}</p></div>
      <div className="ed-shop-tools">
        <div className="ed-category-tabs" ref={tabsRef} role="group" aria-label="Explore material categories">{categories.map(c => <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>)}<span className="tab-indicator" aria-hidden="true" style={{transform:`translateX(${indicator.left}px)`,width:indicator.width}}/></div>
        <form className="ed-finder" onSubmit={e => {e.preventDefault();router.push('/products?q=' + encodeURIComponent(query.trim()));}}>
          <Search size={18}/><label htmlFor="home-compound-search" className="sr-only">Find a compound</label><input id="home-compound-search" placeholder="Find a compound…" value={query} onChange={e => setQuery(e.target.value)}/><button aria-label="Search the material index"><ArrowRight size={19}/></button>
        </form>
      </div>
      <div className={`product-grid ${isBestSellers?'priority-products':''}`} aria-live="polite">{selection.map((p,i) => <ProductCard product={p} key={p.id} style={{animationDelay:`${Math.min(i,8)*40}ms`}}/>)}</div>
      <div className="ed-shop-bottom"><span>Choose any size to see its price, including sold-out presentations.</span><Link href={isBestSellers ? '/products' : '/products?category=' + encodeURIComponent(category)} className="text-link">{isBestSellers ? 'View all materials' : 'View all ' + category.toLowerCase()}<ArrowRight size={18}/></Link></div>
    </section>

    <SectionBreak/>

    <Reveal><div className="container bento">
      <div className="bento-tile bento-doc">
        <figure className="bento-doc-image"><img src="/images/editorial-documentation.webp" width="1200" height="896" loading="lazy" alt="Applied Compounds GHK-Cu vial alongside a paper notebook and navy document folio"/><figcaption>THE DETAILS MATTER / APPLIED COMPOUNDS</figcaption></figure>
        <div className="bento-doc-copy"><p className="eyebrow">03 / KNOW YOUR MATERIAL</p><h2>Good research starts with <em>clear information.</em></h2><p>Look beyond the label. Explore the presentation and find the documentation for your material and lot, all from the product page.</p>
          <div className="bento-document-points"><div><span>01</span><strong>Compound & presentation</strong><small>Identity and vial size, clearly listed.</small></div><div><span>02</span><strong>Product & lot records</strong><small>View available certificates or request a COA.</small></div><div><span>03</span><strong>Research use & handling</strong><small>Review the supplied material documentation.</small></div></div>
          <ButtonLink href="/documentation">Explore the document library</ButtonLink>
        </div>
      </div>

      <div className="bento-tile bento-rewards" id="research-rewards">
        <p className="eyebrow"><Gift size={17}/> THE APPLIED COMPOUNDS EXTRA</p>
        <h2>More to explore. <em>On us.</em></h2>
        <p>Your compounds. Your choice. Unlock up to three complimentary vials as you build your cart.</p>
        <Link href="/products" className="text-link">Build your selection <ArrowRight size={18}/></Link>
        <div className="bento-reward-levels">{[[200,1],[350,2],[500,3]].map(([amount,count]) => <div key={amount}><span className="bento-level-label">SPEND ${amount}</span><strong>{count}<small>{count === 1 ? 'free vial' : 'free vials'}</small></strong></div>)}</div>
        <p className="bento-reward-terms">Paid merchandise before discounts. Maximum 3 free vials per order. Select eligible, available compounds and sizes in your cart. Solutions and accessories excluded.</p>
        <div className="bento-rewards-mark" aria-hidden="true"><Mark/></div>
      </div>

      <div className="bento-tile bento-collections">
        <p className="eyebrow">04 / CONSIDERED TOGETHER</p>
        <h2>Build a collection <em>around your work.</em></h2>
        <p>Explore ready-made selections of individually supplied reference materials. Review each compound, size, and price before adding the set.</p>
        <figure><img src="/images/editorial-packaging.webp" width="1200" height="896" loading="lazy" alt="Applied Compounds presentation box with a navy insert and reference material vials"/><figcaption>APPLIED COMPOUNDS COLLECTIONS · MATERIALS SOLD AS LISTED</figcaption></figure>
        <ButtonLink href="/bundles" secondary>Explore the collections</ButtonLink>
      </div>

      <div className="bento-tile bento-service">
        <p className="eyebrow">05 / A MORE CONSIDERED EXPERIENCE</p>
        <h2>The details, taken care of.</h2>
        <div className="bento-service-row"><Package/><div><h3>Shipping made clear.</h3><p>Complimentary shipping from $150. Review costs in your cart before checkout.</p></div></div>
        <div className="bento-service-row"><ShieldCheck/><div><h3>Your choice of protection.</h3><p>Add optional shipping protection in your cart: $6.99 plus 5% of the order total.</p></div></div>
        <div className="bento-service-row"><UserRound/><div><h3>Everything within reach.</h3><p>Your latest order, selected materials, and saved details, in one account.</p></div></div>
        <Link href="/contact" className="text-link">We're here to help <ArrowUpRight size={17}/></Link>
      </div>
    </div></Reveal>

    <SectionBreak/>

    <Reveal><section className="container ed-collections"><BundleGrid limit={2}/></section></Reveal>
    <Reveal><FAQ/></Reveal>
  </div>;
}
