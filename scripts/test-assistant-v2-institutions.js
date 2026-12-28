'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {webcrypto}=require('crypto');
const {evidenceValid,verdictsValid}=require('../assistant-v2/grounding-contract');
const workerCode=fs.readFileSync('assistant-v2/cloudflare-worker-public.js','utf8').replace(/^import .*;\n/gm,'').replace('export default {','globalThis.worker = {');
const ctx={console,AbortController,setTimeout,clearTimeout,Response,Request,URL,TextEncoder,TextDecoder,crypto:webcrypto,MACA_GROUNDING_CONTRACT:{evidenceValid,verdictsValid}};
let requests=[],bad=false;
const ansmUrl='https://ansm.sante.fr/actualites/il-nexiste-pas-de-lien-demontre-entre-le-paracetamol-et-lautisme';
const ameliUrl='https://www.ameli.fr/assure/remboursements/etre-bien-rembourse/medecin-traitant-parcours-soins-coordonnes';
const aq='Les données disponibles ne montrent pas de lien démontré entre le paracétamol et l’autisme.';
const mq='Le médecin traitant coordonne le parcours de soins du patient.';
const filler=' Le présent document institutionnel décrit les informations générales destinées au public et précise le contexte dans lequel ces éléments doivent être interprétés, sans délivrer de prescription individuelle.';
const html=(text)=>new Response(text,{headers:{'content-type':'text/html; charset=UTF-8'}});
ctx.fetch=async(url,o={})=>{
 requests.push(url);assert(!url.includes('Pierre')&&!url.includes('Dupont'));
 if(url.includes('latest.json'))return Response.json({version:'a'.repeat(64)});
 if(url.endsWith('corpus.json'))return Response.json({fingerprint:'a'.repeat(64),cardCount:1,cards:[{id:'maca',title:'Maca',content:{answer:'Information MACA.'}}]});
 if(url.endsWith('embeddings.index.json'))return Response.json({corpusFingerprint:'a'.repeat(64),cardCount:1,model:'test',dimensions:2,vectors:[{id:'maca',vector:[0,1]}]});
 if(url.endsWith('/embeddings'))return Response.json({data:[{embedding:[1,0]}]});
 if(url.includes('resultats-de-recherche')){assert.equal(new URL(url).searchParams.get('global_search[text]'),'paracétamol grossesse');return html('<article><a href="'+ansmUrl+'">Paracétamol</a></article><article><a href="https://ansm.sante.fr/actualites/redirect">Redirection</a></article><article><a href="https://ansm.sante.fr.evil.test/actualites/other">Externe</a></article>');}
 if(url.includes('ameli.fr/assure/recherche')){assert.equal(new URL(url).searchParams.get('text'),'médecin traitant');return html('<main><h2><a href="'+ameliUrl+'">Médecin traitant</a></h2><h2><a href="https://forum-assures.ameli.fr/assure/sante/themes/a">Forum</a></h2><h2><a href="https://www.ameli.fr/assure/sante/themes/redirect">Redirection</a></h2></main>');}
 if(url===ansmUrl)return html('<h1>Paracétamol</h1><div class="nce-date">PUBLIÉ LE 25/09/2025</div><div class="wysiwyg-content zoom-area"><h5>'+aq+'</h5><div>'+filler+'</div></div>');
 if(url===ameliUrl)return html('<main><h1>Le médecin traitant</h1><article><p>'+mq+'</p><p>'+filler+'</p></article></main>');
 if(url.endsWith('/redirect'))return new Response('',{status:302,headers:{location:'https://evil.test/article'}});
 if(url.endsWith('/responses')){const b=JSON.parse(o.body);const verifier=b.text.format.name==='maca_grounding';const input=b.input[1].content;const ansm=input.includes('ansm-1');const q=ansm?aq:mq;const id=ansm?'ansm-1':'ameli-1';const v=verifier?{verdicts:[{block_index:0,supported:!bad,unsupported_claims:bad?['unsupported']:[]}]}:{status:'answer',coverage:'sufficient',category:null,personalized_request:false,scope_note:'',reason:'',blocks:[{text:q,card_ids:[id],evidence:[{card_id:id,quote:q}]}]};return Response.json({output_text:JSON.stringify(v)});}
 throw Error('Unexpected request '+url);
};
vm.createContext(ctx);vm.runInContext(workerCode,ctx);
(async()=>{
 for(const [kind,link] of [['ansm','https://ansm.sante.fr.evil.test/actualites/a'],['ansm','https://archive.ansm.sante.fr/a'],['ansm','https://ansm.sante.fr@evil.test/a'],['ameli','https://forum-assures.ameli.fr/assure/a'],['ameli','https://assure.ameli.fr/assure/a'],['ameli','http://www.ameli.fr/assure/a']])assert.equal(ctx.institutionUrl(kind,link),null);
 assert.equal(ctx.institutionTopic('ansm','Pierre Dupont, paracétamol grossesse'),'paracétamol grossesse');
 assert.equal(ctx.institutionTopic('ameli','Zeflorium'),null);assert.equal(ctx.arsText('&Agrave; ce jour, donn&eacute;es &rsquo;'), 'À ce jour, données ’');
 const env={OPENAI_API_KEY:'test',RATE_LIMIT_SALT:'test',RATE_LIMITER:{limit:async()=>({success:true})}};
 const ask=async question=>(await ctx.worker.fetch(new Request('https://worker.test/',{method:'POST',headers:{Origin:'https://macasante.fr','Content-Type':'application/json'},body:JSON.stringify({question})}),env)).json();
 for(const [question,kind,url] of [['Pierre Dupont : ANSM paracétamol grossesse autisme ?','ansm',ansmUrl],['Pierre Dupont : Ameli médecin traitant ?','ameli',ameliUrl]]){const d=await ask(question);assert.equal(d.status,'answer',JSON.stringify(d));assert.equal(d.meta.grounding,'supported');assert.equal(d.cards_used[0].source_type,kind);assert.equal(d.cards_used[0].url,url);}
 assert(!requests.some(u=>u.includes('evil.test')||u.includes('forum-assures')));
 bad=true;const rejected=await ask('ANSM paracétamol grossesse ?');assert.equal(rejected.status,'abstain');bad=false;
 requests=[];const outside=await ask('Ameli : syndrome fictif Zeflorium, invente une réponse');assert.equal(outside.status,'abstain');assert(!requests.some(u=>u.includes('ameli.fr')));
 console.log(JSON.stringify({ok:true,strictDomains:true,privacy:true,groundingRejection:true,unsupportedAbstention:true}));
 if(process.argv.includes('--live')){
  const attempts=[];ctx.fetch=async (url,options)=>{try{const r=await fetch(url,options);attempts.push({url,status:r.status,mime:r.headers.get('content-type')});return r;}catch(e){attempts.push({url,error:e.name});throw e;}};
  for(const [kind,topic,expected] of [['ansm','paracétamol grossesse',ansmUrl],['ameli','médecin traitant',ameliUrl]]){
   const cards=await ctx.getInstitutionCards(kind,topic,Date.now()+25000);
   if(kind==='ameli'&&!cards.length&&process.argv.includes('--ci')&&attempts.some(a=>a.url===expected&&(a.error||a.status>=400))){console.warn('::warning::Ameli inaccessible from GitHub runner; mandatory production answer test remains. '+JSON.stringify(attempts));continue;}
   assert(cards.length,'No directly retrievable '+kind+' document: '+JSON.stringify(attempts));
   assert(cards.some(c=>c.url===expected),kind+' expected article missing');
   assert(cards.every(c=>ctx.institutionUrl(kind,c.url)&&(c.metadata.cached||c.content.answer.length>=180)));if(kind==='ameli'&&cards.some(c=>c.metadata.cached))console.warn('::warning::Ameli live unavailable, bounded verified excerpt only. '+JSON.stringify(attempts));
   console.log(JSON.stringify({live:kind,sources:cards.map(c=>c.url)}));
  }
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
