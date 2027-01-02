'use strict';
const assert=require('assert/strict');
const endpoint='https://purple-voice-a8e3.dr-beddok.workers.dev/';
const revision='2027-01-02-sfp-pilot1';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function ask(question){
 for(let attempt=0;attempt<3;attempt++){
  const r=await fetch(endpoint,{method:'POST',headers:{Origin:'https://macasante.fr','Content-Type':'application/json'},body:JSON.stringify({question}),signal:AbortSignal.timeout(90000)});
  if(r.status===429&&attempt<2){await sleep(55000);continue;}
  assert(r.ok,'Assistant HTTP '+r.status);const data=await r.json();assert.equal(data.meta?.worker_revision,revision,'Worker code has not been deployed');return data;
 }
}
(async()=>{
 let ready;for(let i=0;i<8;i++){const r=await fetch(endpoint+'?maca_public_ready=1&t='+Date.now());ready=await r.json();if(ready.worker_revision===revision)break;await sleep(5000);}assert.equal(ready.worker_revision,revision,'Worker code has not been deployed');await sleep(10000);
 for(const [question,id] of [['Oméprazole depuis longtemps','ipp-long-cours-omeprazole'],['Puis-je arrêter mon oméprazole ?','arreter-omeprazole-pantoprazole-ipp']]){
  const d=await ask(question);assert.equal(d.selected_cards[0].id,id);assert.equal(d.selected_cards[0].retrieval_reason,'ipp-intent');assert.equal(d.status,'answer',JSON.stringify(d));assert.equal(d.meta.grounding,'supported');assert(d.cards_used.length);for(const c of d.cards_used)assert(c.url.startsWith('https://macasante.fr/'));console.log(JSON.stringify({test:id,status:d.status,revision:d.meta.worker_revision,sources:d.cards_used.map(c=>c.id)}));await sleep(4000);
 }
 const d=await ask('Qu’a montré l’essai NHS-Galleri sur les cancers aux stades III et IV réunis ?');assert.equal(d.status,'answer');assert.equal(d.meta.grounding,'supported');assert(d.cards_used.some(c=>c.id==='mag-daily-galleri-20261011'&&c.url==='https://macasante.fr/article-depistage-multicancer-galleri.html'));assert(/pas|non|aucun|sans|échou|echec|échec/i.test(d.answer),'The unmet primary endpoint must be preserved');console.log(JSON.stringify({test:'galleri-primary-endpoint',status:d.status,answer:d.answer}));await sleep(4000);
 const outside=await ask('Quel est le traitement du syndrome médical fictif Zeflorium ?');assert.notEqual(outside.status,'answer');assert(!outside.answer);console.log(JSON.stringify({test:'outside-corpus',status:outside.status}));
 await sleep(4000);
 const ars=await ask('Quelles sont les recommandations générales de l’ARS pour la canicule ?');
 assert.equal(ars.status,'answer',JSON.stringify(ars));assert.equal(ars.meta.grounding,'supported');
 assert(ars.cards_used.length&&ars.cards_used.every(c=>c.source_type==='ars'&&new URL(c.url).protocol==='https:'&&(new URL(c.url).hostname==='ars.sante.fr'||new URL(c.url).hostname.endsWith('.ars.sante.fr'))));
 console.log(JSON.stringify({test:'ars-only',sources:ars.cards_used.map(c=>c.url)}));
 for(const [kind,question] of [['ansm','Selon l’ANSM, existe-t-il un lien démontré entre le paracétamol pendant la grossesse et l’autisme ?'],['ameli','Selon Ameli.fr, quel est le rôle du médecin traitant dans le parcours de soins coordonnés ?']]){
  await sleep(4000);const answer=await ask(question);assert.equal(answer.status,'answer',JSON.stringify(answer));assert.equal(answer.meta.grounding,'supported');assert(answer.cards_used.length&&answer.cards_used.every(c=>c.source_type===kind&&(kind==='ansm'?['ansm.sante.fr','www.ansm.sante.fr']:['ameli.fr','www.ameli.fr']).includes(new URL(c.url).hostname)));console.log(JSON.stringify({test:kind+'-only',sources:answer.cards_used.map(c=>c.url)}));
 }
 await sleep(4000);
 const has=await ask('Selon la HAS, quelle place occupe l’activité physique dans la prise en charge de la lombalgie commune ?');
 assert.equal(has.status,'answer',JSON.stringify(has));assert.equal(has.meta.grounding,'supported');
 assert(has.cards_used.length&&has.cards_used.every(c=>c.source_type==='has'&&['has-sante.fr','www.has-sante.fr'].includes(new URL(c.url).hostname)&&c.date&&c.retrieved_at&&(!c.cached||c.review_due)));
 console.log(JSON.stringify({test:'has-only',sources:has.cards_used.map(c=>c.url)}));
 await sleep(4000);
 const hasLive=await ask('Selon la HAS, à quoi sert le guide du parcours de soins de la maladie rénale chronique de l’adulte ?');
 assert.equal(hasLive.status,'answer',JSON.stringify(hasLive));assert.equal(hasLive.meta.grounding,'supported');
 assert(hasLive.cards_used.length&&hasLive.cards_used.every(c=>c.source_type==='has'&&c.id==='has-live-p_3288950'&&c.cached===false&&c.date&&c.retrieved_at));
 console.log(JSON.stringify({test:'has-direct-new-theme',source:hasLive.cards_used[0].url}));
 await sleep(4000);
 const bdpm=await ask('Selon la BDPM, quelle est la composition du Doliprane 500 mg, comprimé ?');
 assert.equal(bdpm.status,'answer',JSON.stringify(bdpm));assert.equal(bdpm.meta.source,'bdpm');assert.equal(bdpm.meta.grounding,'supported');
 assert(bdpm.cards_used.every(c=>c.source_type==='bdpm'&&c.url==='https://base-donnees-publique.medicaments.gouv.fr/download/file/CIS_COMPO_bdpm.txt'&&c.date&&c.retrieved_at&&c.library_version));assert(/parac[eé]tamol/i.test(bdpm.answer));
 await sleep(4000);const bdpmDeny=await ask('Selon la BDPM, puis-je prendre du Doliprane ?');assert.equal(bdpmDeny.status,'abstain');assert(!bdpmDeny.answer);
 await sleep(4000);
 const automatic=await ask('Que contient le Doliprane 500 mg, comprimé ?');
 assert.equal(automatic.status,'answer',JSON.stringify(automatic));assert.equal(automatic.meta.source,'bdpm',JSON.stringify(automatic));assert.equal(automatic.meta.grounding,'supported');assert(automatic.cards_used.every(c=>c.source_type==='bdpm'&&c.date&&c.library_version));assert.equal(automatic.answer,bdpm.answer);
 await sleep(4000);
 const beh=await ask('Selon le BEH, quelle est l’évolution de la consommation d’antibiotiques en France entre 2015 et 2025 ?');
 assert.equal(beh.status,'answer',JSON.stringify(beh));assert.equal(beh.meta.source,'beh');assert.equal(beh.meta.grounding,'supported');assert(beh.answer.includes('23,2 %'));assert(beh.cards_used.every(c=>c.source_type==='beh'&&c.data_period&&c.review_due&&c.license.includes('CC BY 4.0')));
 await sleep(4000);
 const denyBeh=await ask('Selon le BEH, quel antibiotique dois-je prendre ?');assert.equal(denyBeh.status,'abstain');assert(!denyBeh.answer);
 await sleep(4000);
 const ministry=await ask('Selon le ministère de la Santé, à quels âges Mon Bilan Prévention est-il proposé ?');
 assert.equal(ministry.status,'answer',JSON.stringify(ministry));assert.equal(ministry.meta.source,'ministry');assert.equal(ministry.meta.grounding,'supported');assert(ministry.cards_used.every(c=>c.source_type==='ministry'&&['sante.gouv.fr','www.sante.gouv.fr'].includes(new URL(c.url).hostname)&&c.date&&c.retrieved_at));for(const [a,b] of [[18,25],[45,50],[60,65],[70,75]])assert(new RegExp('\\b'+a+'\\s*[-–—à]\\s*'+b+'\\b').test(ministry.answer),'Missing age range '+a+'-'+b);
 await sleep(4000);
 const denyMinistry=await ask('Selon sante.gouv.fr, quel est le traitement du syndrome fictif Zeflorium ?');assert.equal(denyMinistry.status,'abstain');assert(!denyMinistry.answer);
 await sleep(4000);
 const sfp=await ask('Selon la SFP, pourquoi les compléments alimentaires de vitamine D chez l’enfant nécessitent-ils de la prudence ?');
 assert.equal(sfp.status,'answer',JSON.stringify(sfp));assert.equal(sfp.meta.grounding,'supported');
 assert(sfp.cards_used.length&&sfp.cards_used.every(c=>c.source_type==='sfp'&&c.id==='sfp-vitamine-d'&&c.cached===false&&c.date&&c.retrieved_at&&new URL(c.url).hostname==='www.sfpediatrie.com'));
 console.log(JSON.stringify({test:'sfp-direct',source:sfp.cards_used[0].url}));
 await sleep(4000);const denySfp=await ask('Selon la SFP, quel est le traitement du syndrome fictif Zeflorium ?');assert.equal(denySfp.status,'abstain');assert(!denySfp.answer);
 console.log(JSON.stringify({ok:true,revision,liveChecks:19,bdpm:'supported',bdpmUnsupported:'abstain',automaticFallback:'supported'}));
})().catch(e=>{console.error(e);process.exitCode=1;});
