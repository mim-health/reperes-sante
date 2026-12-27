'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {webcrypto}=require('crypto');
const {evidenceValid,verdictsValid}=require('../assistant-v2/grounding-contract');
const workerCode=fs.readFileSync('assistant-v2/cloudflare-worker-public.js','utf8').replace(/^import .*;\n/gm,'').replace('export default {','globalThis.worker = {');
const quote='Les fortes chaleurs nécessitent une vigilance particulière pour les personnes âgées.';
const html='<main><h1>Prévention canicule</h1><p>'+quote+'</p><p>Les informations ci-dessous présentent des mesures générales de prévention pour les populations exposées aux fortes chaleurs durant les périodes estivales.</p></main>';
const search='<main><h2><a href="https://ameli.fr/canicule">Externe</a></h2><h2><a href="//www.ars.sante.fr.evil.test/canicule">Externe</a></h2><h2><a href="//www.bretagne.ars.sante.fr/canicule">Canicule</a></h2><h2><a href="//www.corse.ars.sante.fr/canicule">Redirection</a></h2></main>';
const ctx={console,AbortController,setTimeout,clearTimeout,Response,Request,URL,TextEncoder,TextDecoder,crypto:webcrypto,MACA_GROUNDING_CONTRACT:{evidenceValid,verdictsValid}};
let requests=[];
ctx.fetch=async(url,o={})=>{
 requests.push(url);
 assert(!url.includes('Pierre')&&!url.includes('Dupont'));
 if(url.includes('latest.json'))return Response.json({version:'a'.repeat(64)});
 if(url.endsWith('corpus.json'))return Response.json({fingerprint:'a'.repeat(64),cardCount:1,cards:[{id:'maca',title:'Maca',content:{answer:'Information MACA.'}}]});
 if(url.endsWith('embeddings.index.json'))return Response.json({corpusFingerprint:'a'.repeat(64),cardCount:1,model:'test',dimensions:2,vectors:[{id:'maca',vector:[0,1]}]});
 if(url.endsWith('/embeddings'))return Response.json({data:[{embedding:[1,0]}]});
 if(url.includes('recherche-globale')){assert.equal(new URL(url).searchParams.get('search_ars'),'canicule');return new Response(search,{headers:{'content-type':'text/html'}});}
 if(url==='https://www.bretagne.ars.sante.fr/canicule')return new Response(html,{headers:{'content-type':'text/html'}});
 if(url==='https://www.corse.ars.sante.fr/canicule')return new Response('',{status:302,headers:{location:'https://ameli.fr/canicule'}});
 if(url.endsWith('/responses')){const b=JSON.parse(o.body);const v=b.text.format.name==='maca_grounding'?{verdicts:[{block_index:0,supported:true,unsupported_claims:[]}]}:{status:'answer',coverage:'sufficient',category:null,personalized_request:false,scope_note:'',reason:'',blocks:[{text:quote,card_ids:['ars-1'],evidence:[{card_id:'ars-1',quote}]}]};return Response.json({output_text:JSON.stringify(v)});}
 throw Error('Unexpected request '+url);
};
vm.createContext(ctx);vm.runInContext(workerCode,ctx);
(async()=>{
 assert.equal(ctx.arsUrl('https://ars.sante.fr.evil.test/a'),null);
 assert.equal(ctx.arsUrl('https://ars.sante.fr@evil.test/a'),null);
 assert.equal(ctx.arsUrl('http://www.ars.sante.fr/a'),null);
 assert.equal(ctx.arsUrl('https://www.ars.sante.fr:444/a'),null);
 assert.equal(ctx.arsTopic('Pierre Dupont demande : canicule ?'),'canicule');
 assert.equal(ctx.arsTopic('syndrome fictif Zeflorium'),null);
 const env={OPENAI_API_KEY:'test',RATE_LIMIT_SALT:'test',RATE_LIMITER:{limit:async()=>({success:true})}};
 const ask=question=>ctx.worker.fetch(new Request('https://worker.test/',{method:'POST',headers:{Origin:'https://macasante.fr','Content-Type':'application/json'},body:JSON.stringify({question})}),env);
 const r=await ask('Pierre Dupont demande : que recommande l’ARS pour la canicule ?');
 const d=await r.json();assert.equal(r.status,200);assert.equal(d.status,'answer',JSON.stringify(d));assert.equal(d.cards_used[0].source_type,'ars');assert.equal(d.cards_used[0].url,'https://www.bretagne.ars.sante.fr/canicule');assert.equal(d.meta.grounding,'supported');
 assert(!requests.some(u=>u.includes('ameli.fr')||u.includes('evil.test')));
 requests=[];const outside=await (await ask('syndrome fictif Zeflorium')).json();assert.equal(outside.status,'abstain');assert(!requests.some(u=>u.includes('ars.sante.fr')));
 console.log(JSON.stringify({ok:true,arsOnly:true,personalDataNotSent:true,redirectBlocked:true,groundingPreserved:true}));
 if(process.argv.includes('--live')){
   ctx.fetch=fetch;
   const cards=await ctx.getArsCards('canicule',Date.now()+20000);
   assert(cards.length,'No directly retrievable ARS document');
   assert(cards.every(c=>ctx.arsUrl(c.url)&&c.content.answer.length>=200));
   console.log(JSON.stringify({liveArs:cards.map(c=>c.url)}));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
