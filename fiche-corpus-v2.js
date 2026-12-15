/* MACA individual fiche renderer — shared UX V2 over canonical corpus only. */
(function(){
  'use strict';
  const root=document.querySelector('#seo-fiche');
  const OFFICIAL_LOGO='logo-maca-officiel.svg?v=20260913-logo-officiel1';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const strip=s=>String(s||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  const paragraphs=s=>String(s||'').split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean).map(p=>`<p>${esc(p)}</p>`).join('');
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const STOP=new Set('a au aux avec ce ces cette dans de des du elle en est et faire faut il je la le les ma mais me mes mon ne nos notre nous on ou par pas pour pourquoi que quel quelle quels quelles qui sa se ses son sur un une vos votre vous adulte adultes enfant enfants femme femmes homme hommes sante'.split(' '));
  const tokens=s=>[...new Set(norm(s).split(/\s+/).filter(t=>t.length>=4&&!STOP.has(t)))];
  const overlap=(a,b)=>{const set=new Set(b);return a.filter(x=>set.has(x));};
  const upsertMeta=(name,content)=>{let el=document.querySelector(`meta[name="${name}"]`);if(!el){el=document.createElement('meta');el.name=name;document.head.appendChild(el);}el.content=content;};
  const upsertProperty=(property,content)=>{let el=document.querySelector(`meta[property="${property}"]`);if(!el){el=document.createElement('meta');el.setAttribute('property',property);document.head.appendChild(el);}el.content=content;};
  function failNotFound(){document.title='Fiche introuvable — MACA Santé';upsertMeta('robots','noindex,follow');root.innerHTML='<p class="eyebrow">MACA SANTÉ</p><h1>Fiche introuvable</h1><p><a href="fiches.html">Retour à toutes les fiches →</a></p>';}
  function failTemporary(){document.title='Fiche temporairement indisponible — MACA Santé';root.innerHTML='<p class="eyebrow">MACA SANTÉ</p><h1>Cette fiche est temporairement indisponible</h1><p>Le contenu n’a pas pu être chargé. Vous pouvez réessayer dans quelques instants.</p><p><a href="fiches.html">Retour à toutes les fiches →</a></p>';}
  function resolvedSources(q){
    const direct=Array.isArray(q.sources)?q.sources.filter(s=>s&&/^https?:\/\//i.test(String(s.url||''))):[];
    if(direct.length)return direct;
    const registry=window.SANTEJUSTE_SOURCE_REGISTRY||{};
    return (Array.isArray(q.sourceIds)?q.sourceIds:[]).map(id=>{const s=registry[id];return s&&/^https?:\/\//i.test(String(s.url||''))?{org:s.type||s.name||'Source',title:s.name||id,url:s.url,year:''}:null;}).filter(Boolean);
  }
  function sourcesSection(q){
    const sources=resolvedSources(q);
    if(sources.length){
      const rows=sources.map(s=>{const label=strip(s.label||'');const org=strip(s.org||'');const title=strip(s.title||'');const primary=org||(!title&&label?label:'Source');const secondary=title||(org&&label&&label!==org?label:'');return `<div class="maca-fv2-source"><div class="maca-fv2-source-org">${esc(primary)}</div>${secondary?`<div class="maca-fv2-source-title">${esc(secondary)}${s.year?` · ${esc(s.year)}`:''}</div>`:(s.year?`<div class="maca-fv2-source-title">${esc(s.year)}</div>`:'')}<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Consulter la source →</a></div>`;}).join('');
      return `<section id="sources-scientifiques" tabindex="-1" class="maca-fv2-card maca-fv2-sources"><h2>Sources scientifiques</h2>${rows}${q.verifiedAt?`<p class="maca-fv2-verified">Vérifié le ${esc(q.verifiedAt)}</p>`:''}</section>`;
    }
    const sourceText=strip(q.source||'');
    const sourceUrl=q.url&&/^https?:\/\//i.test(String(q.url||''))?q.url:'';
    if(!sourceText&&!sourceUrl&&!q.verifiedAt)return '';
    return `<section id="sources-scientifiques" tabindex="-1" class="maca-fv2-card maca-fv2-sources"><h2>Sources scientifiques</h2>${sourceText?`<div class="maca-fv2-source"><div class="maca-fv2-source-title">${esc(sourceText)}</div>${sourceUrl?`<a href="${esc(sourceUrl)}" target="_blank" rel="noopener noreferrer">Consulter la source →</a>`:''}</div>`:''}${q.verifiedAt?`<p class="maca-fv2-verified">Vérifié le ${esc(q.verifiedAt)}</p>`:''}</section>`;
  }
  function relatedFiches(q,items){
    const byId=new Map(items.map(x=>[String(x&&x.id||''),x]));
    const explicit=(window.MACA_FICHE_SEO_METADATA?window.MACA_FICHE_SEO_METADATA.relatedIds(q):(Array.isArray(q.relatedIds)?q.relatedIds:[])).map(id=>byId.get(String(id))).filter(x=>x&&String(x.id)!==String(q.id)).slice(0,3);
    if(explicit.length)return explicit;
    const baseTitle=tokens(q.title);const baseKeywords=tokens(q.keywords);if(!baseTitle.length)return [];
    return items.filter(x=>x&&String(x.id)!==String(q.id)&&String(x.category||'')===String(q.category||''))
      .map(x=>{const ct=tokens(x.title);const ck=tokens(x.keywords);const titleShared=overlap(baseTitle,ct);const keywordShared=overlap([...baseTitle,...baseKeywords],[...ct,...ck]);const longShared=titleShared.some(t=>t.length>=7);const eligible=titleShared.length>=2||(titleShared.length===1&&longShared&&keywordShared.length>=3);const score=titleShared.length*10+Math.min(keywordShared.length,6);return {x,eligible,score};})
      .filter(r=>r.eligible).sort((a,b)=>b.score-a.score||String(a.x.title).localeCompare(String(b.x.title),'fr')).slice(0,3).map(r=>r.x);
  }
  function relatedSection(q,items){
    const related=relatedFiches(q,items);if(!related.length)return '';
    const cards=related.map(x=>`<a class="maca-fv2-related-link" href="fiche.html?id=${encodeURIComponent(x.id)}"><span class="maca-fv2-related-category">${esc(x.category||'Question santé')}</span><span class="maca-fv2-related-title">${esc(x.title)}</span></a>`).join('');
    return `<section class="maca-fv2-card maca-fv2-related"><h2>À lire aussi</h2><p class="maca-fv2-related-intro">D’autres fiches MACA proches de ce sujet.</p><div class="maca-fv2-related-grid">${cards}</div></section>`;
  }
  function attachShare(q,canonical){
    const button=document.querySelector('#maca-fv2-share-button');
    const status=document.querySelector('#maca-fv2-share-status');
    if(!button)return;
    const title=`${strip(window.MACA_FICHE_SEO_METADATA?window.MACA_FICHE_SEO_METADATA.title(q):q.title)} — MACA Santé`;
    const shareText=`${title}\nUne réponse santé vérifiée et sourcée.\n${canonical}`;
    const copyLink=async()=>{
      if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(canonical);return true;}
      const area=document.createElement('textarea');area.value=canonical;area.setAttribute('readonly','');area.style.position='fixed';area.style.left='-9999px';document.body.appendChild(area);area.select();const ok=document.execCommand('copy');area.remove();return ok;
    };
    button.addEventListener('click',async()=>{
      if(status)status.textContent='';
      try{
        if(typeof navigator.share==='function'){
          try{
            await navigator.share({title,text:shareText});
            if(status)status.textContent='Partage ouvert.';
            return;
          }catch(error){
            if(error&&error.name==='AbortError')return;
          }
        }
        window.location.href=`https://wa.me/?text=${encodeURIComponent(shareText)}`;
        if(status)status.textContent='Ouverture de WhatsApp…';
      }catch(error){
        try{const copied=await copyLink();if(status)status.textContent=copied?'Lien copié. Vous pouvez le coller dans WhatsApp.':'Le partage n’a pas pu être ouvert.';}catch(_){if(status)status.textContent='Le partage n’a pas pu être ouvert.';}
      }
    });
  }
  function parseAuditDate(value){
    const text=String(value||'');const m=text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return new Date(m?`${m[3]}-${m[2]}-${m[1]}T00:00:00`:text).getTime();
  }
  function renderFiche(q,canonical,items){
    document.body.classList.add('maca-fiche-v2');
    document.querySelectorAll('.site-header .brand img, footer .brand img').forEach(img=>{img.src=OFFICIAL_LOGO;});
    function muscleDetail(q,render){
 const index=["sarcopenie-perte-force-age","proteines-apres-60-ans-masse-musculaire","creatine-apres-50-ans-muscles"].indexOf(q.id);
 if(index<0)return render(q.detail);
 const figures=["<figure style=\"margin:1em 0\"><img style=\"width:100%;height:auto\" src=\"/besoins-proteines-personne-agee.svg\" alt=\"À 70 kg, 70 à 84 g par jour en bonne santé, souvent 84 à 105 g en cas de maladie ou de dénutrition selon avis médical.\"><figcaption>Repères indicatifs à adapter à la fonction rénale et à l'état nutritionnel.</figcaption></figure>","<figure style=\"margin:1em 0\"><img style=\"width:100%;height:auto\" src=\"/aliments-sources-proteines.svg\" alt=\"Graphique des huit portions du tableau, du poulet aux amandes.\"><figcaption>Quantités approximatives, variables selon la préparation.</figcaption></figure>","<figure style=\"margin:1em 0\"><img style=\"width:100%;height:auto\" src=\"/repartition-proteines-journee.svg\" alt=\"Petit déjeuner 23 g, déjeuner 34 g, collation 15 g, dîner 12 g.\"><figcaption>Exemple illustratif, ne constituant pas un programme nutritionnel complet.</figcaption></figure>","<figure style=\"margin:1em 0\"><img style=\"width:100%;height:auto\" src=\"/creatine-phosphocreatine-atp.svg\" alt=\"La phosphocréatine régénère l’ATP utilisé lors de la contraction.\"><figcaption>La phosphocréatine facilite la régénération rapide de l'ATP lors des efforts musculaires.</figcaption></figure>","<figure style=\"margin:1em 0\"><img style=\"width:100%;height:auto\" src=\"/creatine-vieillissement-niveaux-preuve.svg\" alt=\"Force avec exercice, bénéfice modeste. Mobilité et masse musculaire incertaines. Prévention des chutes non démontrée.\"><figcaption>Les données ne démontrent pas un effet anti-âge.</figcaption></figure>","<figure style=\"margin:1em 0\"><img style=\"width:100%;height:auto\" src=\"/creatine-creatinine-fonction-renale.svg\" alt=\"La créatinine peut augmenter et le débit estimé diminuer sans altération réelle de la filtration.\"><figcaption>Une augmentation de la créatinine doit être interprétée médicalement et ne doit jamais être automatiquement attribuée au complément alimentaire.</figcaption></figure>"];
 let t=0;
 const html=q.detail.split(/\n\s*\n/).map(piece=>{
 if(piece.startsWith('|')){
 const table=piece.trim().split('\n').filter(l=>!l.startsWith('|---')).map((l,k)=>'<tr>'+l.slice(1,-1).split('|').map(cell=>{const tag=k?'td':'th';return '<'+tag+' style="padding:.45em;border-bottom:1px solid #ccdcd8;text-align:left">'+esc(cell.trim())+'</'+tag+'>'}).join('')+'</tr>').join('');
 return '<div style="overflow:auto"><table style="width:100%;font-size:.95em">'+table+'</table></div>'+(index===2?figures[4]:['',figures[0],figures[1]][t++]);
 }
 const before=index===1&&piece.startsWith('Les protéines végétales')?figures[2]:index===2&&piece.startsWith('Que montrent les études')?figures[3]:index===2&&piece.startsWith('Quelle forme de créatine')?figures[5]:'';
 return before+render(piece)
 }).join('');
 return (index===0?html.replace("<p>"+esc("Pourquoi perd-on du muscle avec l'âge ?")+"</p>","<figure style=\"margin:1.2em 0\"><img loading=\"lazy\" style=\"width:100%;height:auto\" src=\"/vieillissement-composition-corporelle.svg\" alt=\"À 75 kg, les muscles passent de 30 à 20 kg et la graisse de 20 à 30 kg. Les autres tissus restent à 25 kg.\"><figcaption>Exemple fictif destiné à illustrer le principe, et non une évolution moyenne liée à l'âge.</figcaption></figure>"+'$&').replace("<p>La marche suffit-elle à préserver les muscles ?</p>","<figure style=\"margin:1.2em 0\"><img loading=\"lazy\" style=\"width:100%;height:auto\" src=\"/sarcopenie-test-lever-chaise.svg\" alt=\"Assis, debout, assis, bras croisés devant la poitrine, sur une chaise stable. Se relever cinq fois sans utiliser les bras.\"><figcaption>Un temps supérieur à 15 secondes peut évoquer une diminution de la force musculaire. Ce test ne suffit pas à établir un diagnostic.</figcaption></figure>"+'$&'):html)+["<aside><h3>À lire aussi</h3><ul><li><a href=\"/fiches-seo/proteines-apres-60-ans-masse-musculaire.html\">Combien de protéines faut-il consommer après 60 ans pour préserver ses muscles ?</a></li><li><a href=\"/fiches-seo/creatine-apres-50-ans-muscles.html\">La créatine présente-t-elle un véritable intérêt après 50 ans ?</a></li><li><a href=\"/fiches-seo/chutes.html\">Chutes après 65 ans : comment réduire le risque ?</a></li><li><a href=\"/fiches-seo/perte-poids-involontaire.html\">Je perds du poids sans le vouloir : faut-il s’en inquiéter ?</a></li><li><a href=\"/fiches-seo/marche-30-minutes.html\">Marcher 30 minutes par jour : qu’est-ce que cela change vraiment ?</a></li><li><a href=\"/fiches-seo/prevenir-declin-cognitif-vieillissant.html\">Peut-on prévenir le déclin cognitif en vieillissant ?</a></li></ul></aside>","<aside><h3>À lire aussi</h3><ul><li><a href=\"/fiches-seo/sarcopenie-perte-force-age.html\">Pourquoi perd-on du muscle en vieillissant, même sans perdre de poids ?</a></li><li><a href=\"/fiches-seo/creatine-apres-50-ans-muscles.html\">La créatine présente-t-elle un véritable intérêt après 50 ans ?</a></li><li><a href=\"/fiches-seo/perte-poids-involontaire.html\">Je perds du poids sans le vouloir : faut-il s’en inquiéter ?</a></li><li><a href=\"/fiches-seo/produits-enrichis-proteines-besoins.html\">Produits hyperprotéinés : font-ils maigrir et sont-ils vraiment meilleurs pour la santé ?</a></li><li><a href=\"/fiches-seo/creatine-sport-reins-securite-20260905.html\">Créatine et sport : est-ce dangereux pour les reins ?</a></li></ul></aside>","<aside><h3>À lire aussi</h3><ul><li><a href=\"/fiches-seo/sarcopenie-perte-force-age.html\">Pourquoi perd-on du muscle en vieillissant, même sans perdre de poids ?</a></li><li><a href=\"/fiches-seo/proteines-apres-60-ans-masse-musculaire.html\">Combien de protéines faut-il consommer après 60 ans pour préserver ses muscles ?</a></li><li><a href=\"/fiches-seo/complements-alimentaires-besoin.html\">Compléments alimentaires : en a-t-on vraiment besoin ?</a></li><li><a href=\"/fiches-seo/creatine-sport-reins-securite-20260905.html\">Créatine et sport : est-ce dangereux pour les reins ?</a></li></ul></aside>"][index];
}
const detail=q.detail?`<section class="maca-fv2-card maca-fv2-detail"><h2>Pour mieux comprendre</h2>${muscleDetail(q,paragraphs)}</section>`:'';
    const vigilance=q.watch?`<section class="maca-fv2-card maca-fv2-vigilance"><h2>${esc(q.watchTitle||'Point de vigilance')}</h2>${paragraphs(q.watch)}</section>`:'';
    const verified=q.verifiedAt?`<div class="maca-fv2-sidecard"><strong>Contenu vérifié</strong><p>Vérifié le ${esc(q.verifiedAt)}.</p></div>`:'';
    const sourceBlock=sourcesSection(q);
    const validated=String(q.validationStatus||'').toUpperCase()==='VALIDATED' && (!q.nextAuditAt || parseAuditDate(q.nextAuditAt)>=new Date().setHours(0,0,0,0));
    const validation=validated?'<a class="maca-fv2-validation maca-medical-stamp" href="notre-histoire.html#validation-medicale" aria-label="Validé par un médecin — informations sur la validation médicale"><svg class="maca-medical-stamp-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs><path id="maca-medical-stamp-top" d="M 17 50 A 33 33 0 0 1 83 50"/><path id="maca-medical-stamp-bottom" d="M 17 50 A 33 33 0 0 0 83 50"/></defs><circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width=".8" opacity=".85"/><text font-size="11" font-weight="800" letter-spacing="1.15" fill="currentColor"><textPath href="#maca-medical-stamp-top" startOffset="50%" text-anchor="middle">VALIDÉ PAR</textPath></text><text font-size="10.5" font-weight="800" letter-spacing=".7" fill="currentColor"><textPath href="#maca-medical-stamp-bottom" startOffset="50%" text-anchor="middle">UN MÉDECIN</textPath></text><path d="M 32 50 H 45 M 55 50 H 68" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="50" cy="50" r="2" fill="currentColor"/></svg></a>':'';
    const sourceLink=sourceBlock?'<a class="maca-fv2-source-cta" href="#sources-scientifiques">Voir les sources scientifiques <span aria-hidden="true">↓</span></a>':'';
    const displayTitle=q.headingTitle||(window.MACA_FICHE_SEO_METADATA?window.MACA_FICHE_SEO_METADATA.title(q):q.title);
    root.innerHTML=`<article class="maca-fv2-page"><a class="maca-fv2-back" href="fiches.html">← Toutes les fiches MACA Santé</a><header class="maca-fv2-hero"><div class="maca-fv2-brandline"><img src="${OFFICIAL_LOGO}" alt="Logo MACA Santé"><span>MACA Santé</span></div><div class="maca-fv2-meta"><span class="maca-fv2-category">${esc(q.category||'Question santé')}</span><span class="maca-fv2-readtime">À lire en 3 min</span></div><h1>${esc(displayTitle)}</h1>${validation}<div class="maca-fv2-accent" aria-hidden="true"></div></header><div class="maca-fv2-grid"><div class="maca-fv2-main"><section class="maca-fv2-card maca-fv2-short"><div class="maca-fv2-kicker">Réponse courte</div>${paragraphs(q.answer||'')}${sourceLink}</section>${detail}${vigilance}<section class="maca-fv2-share maca-fv2-share-top"><div><strong>Partager cette fiche</strong><p>WhatsApp, messages ou autres applications.</p><p id="maca-fv2-share-status" class="maca-fv2-share-status" aria-live="polite"></p></div><button id="maca-fv2-share-button" type="button">Partager</button></section>${sourceBlock}${relatedSection(q,items)}</div><aside class="maca-fv2-side" aria-label="Repères sur la fiche">${verified}<div class="maca-fv2-sidecard"><strong>Information générale</strong><p>MACA Santé informe et ne remplace pas un avis médical.</p></div></aside></div></article>`;
    attachShare(q,canonical);
  }
  function render(q,items){
    const canonical=`https://macasante.fr/fiches-seo/${encodeURIComponent(q.id)}.html`;const title=`${strip(window.MACA_FICHE_SEO_METADATA?window.MACA_FICHE_SEO_METADATA.title(q):q.title)} — MACA Santé`;const desc=window.MACA_FICHE_SEO_METADATA?window.MACA_FICHE_SEO_METADATA.description(q):strip(q.answer||'Réponse santé claire et sourcée sur MACA Santé.').slice(0,155);const modified=q.verifiedAt||q.updatedAt||'2026-08-25';
    document.title=title;upsertMeta('description',desc);upsertMeta('robots','index,follow');upsertProperty('og:type','article');upsertProperty('og:site_name','MACA Santé');upsertProperty('og:locale','fr_FR');upsertProperty('og:title',title);upsertProperty('og:description',desc);upsertProperty('og:url',canonical);upsertMeta('twitter:card','summary');upsertMeta('twitter:title',title);upsertMeta('twitter:description',desc);
    let link=document.querySelector('link[rel="canonical"]');if(!link){link=document.createElement('link');link.rel='canonical';document.head.appendChild(link);}link.href=canonical;
    document.querySelectorAll('script[data-maca-schema="fiche"]').forEach(el=>el.remove());const schema=document.createElement('script');schema.type='application/ld+json';schema.dataset.macaSchema='fiche';schema.textContent=JSON.stringify({'@context':'https://schema.org','@type':'MedicalWebPage',headline:strip(window.MACA_FICHE_SEO_METADATA?window.MACA_FICHE_SEO_METADATA.title(q):q.title),description:desc,url:canonical,inLanguage:'fr-FR',isPartOf:{'@type':'WebSite',name:'MACA Santé',url:'https://macasante.fr/'},publisher:{'@type':'Organization',name:'MACA Santé',url:'https://macasante.fr/'},dateModified:modified,mainEntity:{'@type':'MedicalEntity',name:strip(q.title)}});document.head.appendChild(schema);
    renderFiche(q,canonical,items);
  }
  const id=new URLSearchParams(location.search).get('id');if(!id){failNotFound();return;}if(!window.MACA_CORPUS_READY||typeof window.MACA_CORPUS_READY.then!=='function'){failTemporary();return;}
  window.MACA_CORPUS_READY.then(()=>{if(typeof window.MACA_BUILD_CANONICAL_CORPUS!=='function')throw new Error('canonicalizer missing');const items=window.MACA_BUILD_CANONICAL_CORPUS();const q=items.find(x=>String(x.id)===String(id));if(!q){failNotFound();return;}render(q,items);}).catch(err=>{console.error('[MACA fiche V2]',err);failTemporary();});
  window.MACA_FICHE_V2_UI={version:'2026-09-19-mobile-share-fix4',relatedFiches};
})();
