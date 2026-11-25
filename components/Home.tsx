'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ArrowUpRight, Gift, Package, Search, ShieldCheck, UserRound } from 'lucide-react';
import { catalog, featured } from '@/lib/catalog';
import { ButtonLink, Mark } from './Shared';
import { ProductCard } from './Catalog';
import { BundleGrid, FAQ } from './Pages';
import { Reveal } from './Reveal';

const categories = ['Featured', 'Single compounds', 'Blends', 'Solutions'];

export function Home() {
  const router = useRouter();
  const [category, setCategory] = useState('Featured');
  const [query, setQuery] = useState('');
  const selection = category === 'Featured' ? featured : catalog.filter(p => p.category === category).slice(0, 4);

  return <div className="editorial-home">
    <section className="ed-hero">
      <div className="container ed-hero-grid">
        <div className="ed-hero-copy">
          <p className="eyebrow"><span className="ed-index">01 /</span> THE APPLIED COMPOUNDS RESEARCH COLLECTION</p>
          <h1>Built for<br/><em>research.</em></h1>
          <p className="ed-lead">Peptides and reference materials for in-vitro laboratory use. Explore the compound, choose your presentation, and find the details that matter.</p>
          <div className="ed-actions"><ButtonLink href="/products">Shop research materials</ButtonLink><Link href="/documentation" className="text-link">Find a COA <ArrowUpRight size={17}/></Link></div>
          <p className="ed-use-note">FOR IN-VITRO LABORATORY RESEARCH ONLY</p>
        </div>
        <figure className="ed-hero-image">
          <img src="/images/priority-collection.webp" srcSet="/images/priority-collection-small.webp 800w, /images/priority-collection.webp 1600w" sizes="(max-width: 800px) 100vw, 60vw" width="1600" height="1600" alt="GHK-Cu, AC-RT and AC-TRZ Applied Compounds Reference Materials with cobalt caps and matte white packaging" fetchPriority="high"/>
          <figcaption><span>APPLIED COMPOUNDS / MATERIAL STUDY 001</span><Link href="/bundles">Explore the collection <ArrowUpRight size={16}/></Link></figcaption>
        </figure>
      </div>
    </section>

    <div className="ed-benefits"><div className="container">
      <Link href="/legal/shipping"><Package size={22}/><span><strong>Shipping, on us.</strong><small>On $150+ in materials</small></span><ArrowUpRight size={17}/></Link>
      <Link href="#research-rewards"><Gift size={22}/><span><strong>A little more discovery.</strong><small>Complimentary vials from $200</small></span><ArrowUpRight size={17}/></Link>
      <Link href="/products"><span className="ed-percent">%</span><span><strong>More vials. Better value.</strong><small>2 vials: 4% off · 3+ vials: 6% off</small></span><ArrowUpRight size={17}/></Link>
    </div></div>

    <section className="container ed-shop" id="explore-materials">
      <div className="ed-section-heading"><div><p className="eyebrow">02 / THE MATERIAL INDEX</p><h2>Find your next material.</h2></div><p>{catalog.length} reference materials.<br/>Find the compound. Choose the size.</p></div>
      <div className="ed-shop-tools">
        <div className="ed-category-tabs" role="group" aria-label="Explore material categories">{categories.map(c => <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>{c}{category === c && <span aria-hidden="true"/>}</button>)}</div>
        <form className="ed-finder" onSubmit={e => {e.preventDefault();router.push('/products?q=' + encodeURIComponent(query.trim()));}}>
          <Search size={18}/><label htmlFor="home-compound-search" className="sr-only">Find a compound</label><input id="home-compound-search" placeholder="Find a compound…" value={query} onChange={e => setQuery(e.target.value)}/><button aria-label="Search the material index"><ArrowRight size={19}/></button>
        </form>
      </div>
      <div className={`product-grid ${category==='Featured'?'priority-products':''}`} aria-live="polite">{selection.map(p => <ProductCard product={p} key={p.id}/>)}</div>
      <div className="ed-shop-bottom"><span>Choose any size to see its price, including sold-out presentations.</span><Link href={category === 'Featured' ? '/products' : '/products?category=' + encodeURIComponent(category)} className="text-link">{category === 'Featured' ? 'View all materials' : 'View all ' + category.toLowerCase()}<ArrowRight size={18}/></Link></div>
    </section>

    <Reveal><section className="ed-documentation">
      <div className="container ed-document-grid">
        <figure className="ed-document-image"><img src="/images/editorial-documentation.webp" width="1200" height="896" loading="lazy" alt="Applied Compounds GHK-Cu vial alongside a paper notebook and navy document folio"/><figcaption>THE DETAILS MATTER / APPLIED COMPOUNDS</figcaption></figure>
        <div className="ed-document-copy"><p className="eyebrow">03 / KNOW YOUR MATERIAL</p><h2>Good research<br/>starts with<br/><em>clear information.</em></h2><p>Look beyond the label. Explore the presentation and find the documentation for your material and lot, all from the product page.</p>
          <div className="ed-document-points"><div><span>01</span><strong>Compound & presentation</strong><small>Identity and vial size, clearly listed.</small></div><div><span>02</span><strong>Product & lot records</strong><small>View available certificates or request a COA.</small></div><div><span>03</span><strong>Research use & handling</strong><small>Review the supplied material documentation.</small></div></div>
          <ButtonLink href="/documentation">Explore the document library</ButtonLink>
        </div>
      </div>
    </section></Reveal>

    <Reveal><section className="ed-rewards" id="research-rewards">
      <div className="container ed-reward-grid"><div><p className="eyebrow"><Gift size={17}/> THE APPLIED COMPOUNDS EXTRA</p><h2>More to explore.<br/><em>On us.</em></h2><p>Your compounds. Your choice. Unlock up to three complimentary vials as you build your cart.</p><Link href="/products" className="text-link">Build your selection <ArrowRight size={18}/></Link></div>
        <div><div className="ed-reward-levels">{[[200,1],[350,2],[500,3]].map(([amount,count]) => <div key={amount}><span className="ed-level-label">SPEND ${amount}</span><strong>{count}<small>{count === 1 ? 'free vial' : 'free vials'}</small></strong><span className="ed-level-line"/><p>{count === 1 ? 'Your first extra.' : count === 2 ? 'A little more possibility.' : 'The complete reward.'}</p></div>)}</div><p className="ed-reward-terms">Paid merchandise before discounts. Maximum 3 free vials per order. Select eligible, available compounds and sizes in your cart. Solutions and accessories excluded.</p></div>
      </div><div className="ed-reward-mark" aria-hidden="true"><Mark/></div>
    </section></Reveal>

    <Reveal><section className="container ed-collections">
      <div className="ed-collection-intro"><div><p className="eyebrow">04 / CONSIDERED TOGETHER</p><h2>Build a collection<br/><em>around your work.</em></h2><p>Explore ready-made selections of individually supplied reference materials. Review each compound, size, and price before adding the set.</p><ButtonLink href="/bundles" secondary>Explore the collections</ButtonLink></div><figure><img src="/images/editorial-packaging.webp" width="1200" height="896" loading="lazy" alt="Applied Compounds presentation box with a navy insert and reference material vials"/><figcaption>APPLIED COMPOUNDS PACKAGING CONCEPT · MATERIALS SOLD AS LISTED</figcaption></figure></div>
      <BundleGrid limit={2}/>
    </section></Reveal>

    <Reveal><section className="ed-service"><div className="container"><div className="ed-section-heading"><div><p className="eyebrow">05 / A MORE CONSIDERED EXPERIENCE</p><h2>The details, taken care of.</h2></div><Link href="/contact" className="text-link">We're here to help <ArrowUpRight size={17}/></Link></div><div className="ed-service-grid">
      <Link href="/legal/shipping"><Package/><span className="ed-service-number">01</span><h3>Shipping made clear.</h3><p>Complimentary shipping from $150. Review shipping costs in your cart before checkout.</p><span className="text-link">Shipping details <ArrowUpRight size={17}/></span></Link>
      <Link href="/cart"><ShieldCheck/><span className="ed-service-number">02</span><h3>Your choice of protection.</h3><p>Add optional shipping protection in your cart: $6.99 plus 5% of the order total before protection.</p><span className="text-link">View your cart <ArrowUpRight size={17}/></span></Link>
      <Link href="/account"><UserRound/><span className="ed-service-number">03</span><h3>Everything within reach.</h3><p>Your latest order, selected materials, and saved details. A simple home for your research account.</p><span className="text-link">Your account <ArrowUpRight size={17}/></span></Link>
    </div></div></section></Reveal>
    <Reveal><FAQ/></Reveal>
  </div>;
}
