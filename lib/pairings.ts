/** Compounds commonly studied together in research literature and community stacks. One companion per id, shown as a cart cross-sell. Notes describe the shared research angle only — the paired product's own name is already shown next to the note. */
export const pairings: Record<string,{with:string;note:string}> = {
 'bpc-157-analytical-reference-standard':{with:'tb-500-reference-material',note:'Often studied together in connective-tissue and recovery research.'},
 'tb-500-reference-material':{with:'bpc-157-analytical-reference-standard',note:'Often studied together in connective-tissue and recovery research.'},
 'ghk-cu-analytical-reference-standard':{with:'bpc-157-analytical-reference-standard',note:'Frequently paired for skin and connective-tissue research.'},
 'kpv-analytical-reference-standard':{with:'bpc-157-analytical-reference-standard',note:'Commonly studied together for gut- and inflammation-pathway research.'},
 'cjc-1295-dac-reference-material':{with:'ipamorelin-analytical-reference-standard',note:'Commonly combined for sustained-and-pulsatile GH-release research.'},
 'ipamorelin-analytical-reference-standard':{with:'cjc-1295-dac-reference-material',note:'Commonly combined for sustained-and-pulsatile GH-release research.'},
 'tesamorelin-reference-material':{with:'ipamorelin-analytical-reference-standard',note:'Often studied together for growth-hormone-axis research.'},
 'igf-1-lr3-reference-material':{with:'ipamorelin-analytical-reference-standard',note:'Frequently combined in growth-signaling research.'},
 'cjc-1295-ipamorelin-blend-reference-material':{with:'igf-1-lr3-reference-material',note:'Often stacked together in growth-signaling research.'},
 'tesamorelin-ipamorelin':{with:'igf-1-lr3-reference-material',note:'Often stacked together in growth-signaling research.'},
 'semax-analytical-reference-standard':{with:'selank-analytical-reference-standard',note:'Frequently paired in neurocognitive research stacks.'},
 'selank-analytical-reference-standard':{with:'semax-analytical-reference-standard',note:'Frequently paired in neurocognitive research stacks.'},
 'semax-solution-reference-material':{with:'selank-solution-reference-material',note:'Frequently paired in neurocognitive research stacks.'},
 'selank-solution-reference-material':{with:'semax-solution-reference-material',note:'Frequently paired in neurocognitive research stacks.'},
 'retatrutide-reference-material':{with:'cagrilintide-analytical-reference-standard',note:'Commonly studied together for dual-mechanism metabolic research.'},
 'tirzepatide-reference-material':{with:'cagrilintide-analytical-reference-standard',note:'Commonly studied together for dual-mechanism metabolic research.'},
 'semaglutide-reference-material':{with:'cagrilintide-analytical-reference-standard',note:'Commonly studied together for dual-mechanism metabolic research.'},
 'cagrilintide-analytical-reference-standard':{with:'tirzepatide-reference-material',note:'Commonly studied together for dual-mechanism metabolic research.'},
 '5-amino-1mq-reference-material':{with:'nad-plus-reference-material',note:'Often paired in metabolic and cellular-energy research.'},
 'adamax-research-material':{with:'5-amino-1mq-reference-material',note:'Often studied together for fat-metabolism research.'},
 'mots-c-analytical-reference-standard':{with:'5-amino-1mq-reference-material',note:'Commonly combined in metabolic-optimization research.'},
 'nad-plus-reference-material':{with:'glutathione-gsh-analytical-reference-standard',note:'Frequently studied together for oxidative-stress research.'},
 'glutathione-gsh-analytical-reference-standard':{with:'nad-plus-reference-material',note:'Frequently studied together for cellular-energy research.'},
 'ss-31-reference-material':{with:'nad-plus-reference-material',note:'Often paired in mitochondrial-health research.'},
 'melanotan-ii-analytical-reference-standard':{with:'pt-141-reference-material',note:'Often studied together in melanocortin-pathway research.'},
 'pt-141-reference-material':{with:'melanotan-ii-analytical-reference-standard',note:'Often studied together in melanocortin-pathway research.'},
 'pt-141-solution-reference-material':{with:'melanotan-ii-analytical-reference-standard',note:'Often studied together in melanocortin-pathway research.'},
 'melanotan-i-afamelanotide-analytical-reference-standard':{with:'pt-141-reference-material',note:'Often studied together in melanocortin-pathway research.'},
 'thymosin-alpha-1-analytical-reference-standard':{with:'epithalon-analytical-reference-standard',note:'Frequently paired in longevity-focused research.'},
 'epithalon-analytical-reference-standard':{with:'thymosin-alpha-1-analytical-reference-standard',note:'Frequently paired in longevity-focused research.'},
 'bpc-157-tb-500-research-blend':{with:'ghk-cu-analytical-reference-standard',note:'Often paired for full-spectrum connective-tissue research.'},
 'bpc-157-tb-500-kpv-research-blend':{with:'thymosin-alpha-1-analytical-reference-standard',note:'Commonly paired for combined repair-and-immune research.'},
 'bpc-157-ghk-cu-tb-500-research-blend':{with:'kpv-analytical-reference-standard',note:'Often studied together for broader inflammatory-pathway research.'},
};
/** First unmet pairing suggestion for what's already in the cart, checked in the order the items were added so the most recent add drives the suggestion. */
export function pairingSuggestion(cartIds:string[],isAvailable:(id:string)=>boolean=()=>true):{with:string;note:string}|null{
 for(let i=cartIds.length-1;i>=0;i--){
  const pair=pairings[cartIds[i]];
  if(pair&&!cartIds.includes(pair.with)&&isAvailable(pair.with))return pair;
 }
 return null;
}
