#!/usr/bin/env node
'use strict';

/*
 * MACA SEO static fiche generator.
 * Produces one crawlable HTML document per canonical fiche while keeping
 * fiche.html?id=... as the current interactive/user-facing URL.
 */
const fs=require('fs'),path=require('path'),vm=require('vm');
const seo=require('../fiche-seo-metadata.js');
const ROOT=path.resolve(__dirname,'..');
const siteShell=require('./site-shell');
const OUT=path.join(ROOT,'fiches-seo');
const DATA=path.join(ROOT,'fiches-data');
const read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const strip=s=>String(s||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const isoDate=s=>{const v=String(s||'');let m=v.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[0];m=v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?`${m[3]}-${m[2]}-${m[1]}`:'2026-10-02';};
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
const paras=s=>String(s||'').split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean).map(x=>`<p>${esc(x)}</p>`).join('');
const manifestCtx={window:{}};vm.runInNewContext(read('corpus-manifest.js'),manifestCtx);
const ctx={console,setTimeout,clearTimeout,CustomEvent:function(){}};ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
for(const raw of manifestCtx.window.MACA_CORPUS_MANIFEST){const f=String(raw).split('?')[0];vm.runInContext(read(f),ctx,{filename:f});}
// Match the validated browser replay before exporting any individual fiche.
const originalHealth=ctx.healthQuestions;
ctx.healthQuestions=ctx.extraAuditedQuestions;
vm.runInContext(read('migration-sante-mentale-v2-2026-09-07.js'),ctx);
ctx.extraAuditedQuestions=ctx.healthQuestions;
ctx.healthQuestions=originalHealth;
vm.runInContext(read('corpus-canonicalizer.js'),ctx,{filename:'corpus-canonicalizer.js'});
for(const file of ['source-registry.js','source-registry-magnesium.js']) vm.runInContext(read(file),ctx,{filename:file});
const items=Array.from(ctx.MACA_BUILD_CANONICAL_CORPUS()).map(x=>JSON.parse(JSON.stringify(x)));
require('./editorial-publish').validateCanonicalFiches(items);
fs.rmSync(DATA,{recursive:true,force:true});fs.mkdirSync(DATA,{recursive:true});
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
for(const q of items){
  const relatedIds=new Set(seo.relatedIds(q));
  const relatedMetadata=items.filter(x=>x.id!==q.id && (x.category===q.category || relatedIds.has(x.id))).map(x=>({id:x.id,title:x.title,category:x.category,keywords:x.keywords}));
  fs.writeFileSync(path.join(DATA,String(q.id)+'.json'),JSON.stringify({fiche:q,related:relatedMetadata}));
  const id=String(q.id); const canonical=`https://macasante.fr/fiches-seo/${encodeURIComponent(id)}.html`;
  const title=strip(seo.title(q)); const desc=seo.description(q);
  const related=seo.relatedIds(q).map(id=>items.find(item=>item.id===id)).filter(item=>item&&item.id!==q.id).slice(0,3);
  const relatedHtml=related.length?`<section class="maca-fv2-card maca-fv2-related"><h2>À lire aussi</h2><ul>${related.map(item=>`<li><a href="${encodeURIComponent(item.id)}.html">${esc(item.title)}</a></li>`).join('')}</ul></section>`:'';
  const directSources=(Array.isArray(q.sources)?q.sources:[]).filter(s=>s&&/^https?:\/\//.test(String(s.url||'')));
  const registry=ctx.SANTEJUSTE_SOURCE_REGISTRY||{};
  const refs=directSources.length?directSources:(Array.isArray(q.sourceIds)?q.sourceIds:[]).map(id=>registry[id]).filter(Boolean);
  if(!refs.length && q.url && /^https?:\/\//.test(q.url))refs.push({url:q.url,title:q.source||'Source'});
  const sources=refs.filter(s=>/^https?:\/\//.test(String(s.url||''))).map(s=>`<li><a href="${esc(s.url)}" rel="noopener noreferrer">${esc([s.org,s.title||s.label||s.name,s.year].filter(Boolean).join(' · ')||'Source')}</a></li>`).join('');
  const validated=String(q.validationStatus||'').toUpperCase()==='VALIDATED' && (!q.nextAuditAt || new Date(isoDate(q.nextAuditAt)+'T00:00:00').getTime()>=new Date().setHours(0,0,0,0));
  const validation=validated?'<a class="maca-fv2-validation" href="../notre-histoire.html#validation-medicale">Validée médicalement</a>':'';
  const sourceLink=sources?'<a class="maca-fv2-source-cta" href="#sources-scientifiques">Voir les sources scientifiques <span aria-hidden="true">↓</span></a>':'';

  const schema=JSON.stringify({'@context':'https://schema.org','@type':'MedicalWebPage',headline:title,description:desc,url:canonical,inLanguage:'fr-FR',isPartOf:{'@type':'WebSite',name:'MACA Santé',url:'https://macasante.fr/'},publisher:{'@type':'Organization',name:'MACA Santé',url:'https://macasante.fr/'},dateModified:isoDate(q.verifiedAt||q.updatedAt)});
  const html=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="maca-content-version" content="${esc(q.validation?.contentHash||'')}"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} — MACA Santé</title><meta name="description" content="${esc(desc)}"><meta property="og:type" content="article"><meta property="og:title" content="${esc(title)} — MACASANTÉ"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canonical}"><meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large"><link rel="canonical" href="${canonical}"><link rel="stylesheet" href="../styles-v2.css?v=20260822-1"><link rel="stylesheet" href="../maca-mediterranean-theme.css?v=20260824-4"><link rel="stylesheet" href="../maca-fiche-v2.css?v=20261010-trust1"><script type="application/ld+json">${schema.replace(/</g,'\\u003c')}</script></head><body class="library-page maca-fiche-v2"><header class="site-header"><a class="brand" href="/"><img src="../logo-maca-officiel.svg?v=20260913-logo-officiel1" alt="Logo MACA Santé"><span class="brand-word">MACA Santé</span></a><nav><a href="/">Accueil</a><a href="../fiches.html">Toutes les fiches</a></nav></header><main><section class="section library-section standalone-library"><article class="maca-fv2-page"><a class="maca-fv2-back" href="../fiches.html">← Toutes les fiches MACA Santé</a><header class="maca-fv2-hero"><p class="eyebrow">${esc(q.category||'QUESTION SANTÉ')}</p><h1>${esc(q.headingTitle||title)}</h1>${validation}</header><div class="maca-fv2-main"><section class="maca-fv2-card maca-fv2-short"><div class="maca-fv2-kicker">Réponse courte</div>${paras(q.answer||'')}${sourceLink}</section>${q.detail?`<section class="maca-fv2-card maca-fv2-detail"><h2>Pour mieux comprendre</h2>${muscleDetail(q,paras)}</section>`:''}${q.watch?`<section class="maca-fv2-card maca-fv2-vigilance"><h2>${esc(q.watchTitle||'Point de vigilance')}</h2>${paras(q.watch)}</section>`:''}${relatedHtml}${sources?`<section id="sources-scientifiques" tabindex="-1" class="maca-fv2-card maca-fv2-sources"><h2>Sources scientifiques</h2><ul>${sources}</ul>${q.verifiedAt?`<p class="maca-fv2-verified">Vérifié le ${esc(q.verifiedAt)}</p>`:''}</section>`:''}</div></article></section></main><footer><p>MACA Santé — information générale en santé, ne remplace pas un avis médical.</p></footer></body></html>`;
  fs.writeFileSync(path.join(OUT,`${id}.html`),siteShell.enhance(html,`fiches-seo/${id}.html`));
}
// SEO P2: publicly discoverable thematic index; titles and URLs are generated
// from the already validated canonical corpus, not rewritten medical content.
const grouped=new Map();
for(const item of items){
 const cat=String(item.category||'Autres questions de santé');
 if(!grouped.has(cat))grouped.set(cat,[]);
 grouped.get(cat).push(item);
}
const groups=[...grouped].sort(([a],[b])=>a.localeCompare(b,'fr')).map(([cat,list])=>
 `<section><h2>${esc(cat)}</h2><ul>${list.sort((a,b)=>seo.title(a).localeCompare(seo.title(b),'fr')).map(q=>`<li><a href="fiches-seo/${encodeURIComponent(q.id)}.html">${esc(seo.title(q))}</a></li>`).join('')}</ul></section>`).join('');
const directory=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Annuaire des fiches santé par thème — MACASANTÉ</title><meta name="description" content="Parcourez toutes les fiches santé MACASANTÉ, regroupées par grands thèmes, avec leurs sources médicales."><meta name="robots" content="index,follow"><link rel="canonical" href="https://macasante.fr/annuaire-fiches.html"><link rel="stylesheet" href="styles-v2.css"><style>main{max-width:1000px;margin:auto;padding:32px 22px 70px}section{margin:28px 0}li{margin:8px 0;line-height:1.5}a{color:inherit}</style></head><body><header><a href="/">MACASANTÉ</a> · <a href="fiches.html">Recherche de fiches</a></header><main><h1>Toutes les fiches santé, par thème</h1><p>Retrouvez les fiches médicales MACASANTÉ, classées par sujet.</p>${groups}</main><footer><a href="fiches.html">Revenir à la bibliothèque</a></footer></body></html>`;
fs.writeFileSync(path.join(ROOT,'annuaire-fiches.html'),siteShell.enhance(directory,'annuaire-fiches.html'));
console.log(`Generated ${items.length} static SEO fiche pages in fiches-seo/`);
