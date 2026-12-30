'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {webcrypto}=require('crypto');
const {evidenceValid,verdictsValid}=require('../assistant-v2/grounding-contract');
const workerCode=fs.readFileSync('assistant-v2/cloudflare-worker-public.js','utf8').replace(/^import .*;\n/gm,'').replace('export default {','globalThis.worker = {');
const ctx={console,AbortController,setTimeout,clearTimeout,Response,Request,URL,TextEncoder,TextDecoder,crypto:webcrypto,MACA_GROUNDING_CONTRACT:{evidenceValid,verdictsValid}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('assistant-v2/has-library.js','utf8'),ctx);
vm.runInContext(workerCode,ctx);
const docs=ctx.MACA_HAS_LIBRARY.documents;
const first=docs.find(d=>d.id==='has-lombalgie-2019'),quote=first.excerpt;
let requests=[],bad=false,real=false;
ctx.fetch=async (url,o={})=>{
 requests.push(url);
 assert(!url.includes('Pierre')&&!url.includes('Dupont'));
 if(url.includes('has-sante.fr'))return new Response('',{status:403}); // simulate inaccessible public source; use dated fallback
 if(url.includes('latest.json'))return Response.json({version:'a'.repeat(64)});
 if(url.endsWith('corpus.json'))return Response.json({fingerprint:'a'.repeat(64),cardCount:1,cards:[{id:'maca',title:'Maca',content:{answer:'Information MACA.'}}]});
 if(url.endsWith('embeddings.index.json'))return Response.json({corpusFingerprint:'a'.repeat(64),cardCount:1,model:'test',dimensions:2,vectors:[{id:'maca',vector:[0,1]}]});
 if(url.endsWith('/embeddings'))return Response.json({data:[{embedding:[1,0]}]});
 if(url.endsWith('/responses')){
  if(real)return fetch(url,o);
  const b=JSON.parse(o.body),isVerify=b.text.format.name==='maca_grounding';
  if(!isVerify){assert(b.input[0].content.includes('HAS exclusivement'));assert(b.input[1].content.includes(first.id));}
  const v=isVerify?{verdicts:[{block_index:0,supported:!bad,unsupported_claims:bad?['unsupported']:[]}]}:{status:'answer',coverage:'sufficient',category:null,personalized_request:false,scope_note:'',reason:'',blocks:[{text:quote,card_ids:[first.id],evidence:[{card_id:first.id,quote}]}]};
  return Response.json({output_text:JSON.stringify(v)});
 }
 throw Error('Unexpected request '+url);
};
(async()=>{
 assert(docs.length>=4);
 assert.equal(new Set(docs.map(d=>d.id)).size,docs.length);
 assert.equal(new Set(docs.map(d=>d.url)).size,docs.length);
 for(const d of docs){
  assert(d.verifiedAt&&d.reviewDue&&d.publicationDate&&d.population&&d.aliases.length);
  assert(ctx.hasUrl(d.url));
  assert(ctx.hasEligible(d,Date.parse(d.verifiedAt+'T12:00:00Z')));
  assert(!ctx.hasEligible(d,Date.parse(d.reviewDue+'T00:00:00Z')));
  assert(!ctx.hasEligible({...d,status:'withdrawn'},Date.parse(d.verifiedAt+'T12:00:00Z')));
  assert(!ctx.hasEligible({...d,reviewDue:'invalid'},Date.parse(d.verifiedAt+'T12:00:00Z')));
  assert.equal(ctx.getHasCards(d.id,Date.parse(d.reviewDue+'T00:00:00Z')).length,0);
  assert(d.excerpt.split(/\s+/).length<=25,'Only short attributable excerpts in initial library');
 }
 for(const badUrl of ['https://has-sante.fr.evil.test/jcms/c_2961499/fr/lombalgie-commune','https://has-sante.fr@evil.test/jcms/c_2961499/fr/lombalgie-commune','http://has-sante.fr/jcms/c_2961499/fr/lombalgie-commune','https://www.has-sante.fr:444/jcms/c_2961499/fr/lombalgie-commune','https://www.has-sante.fr/jcms/c_9999999/fr/not-approved','https://www.has-sante.fr/jcms/c_2961499/fr/lombalgie-commune?private=1'])assert.equal(ctx.hasUrl(badUrl),null);
 assert.equal(ctx.hasTopic('Pierre Dupont demande : selon la HAS, lombalgie ?'),first.id);
 assert.equal(ctx.hasTopic('syndrome fictif Zeflorium'),null);
 assert.equal(ctx.hasTopic('diabète de type 1'),null);
 const env={OPENAI_API_KEY:'test',RATE_LIMIT_SALT:'test',RATE_LIMITER:{limit:async()=>({success:true})}};
 const ask=async (question,e=env)=>(await ctx.worker.fetch(new Request('https://worker.test/',{method:'POST',headers:{Origin:'https://macasante.fr','Content-Type':'application/json'},body:JSON.stringify({question})}),e)).json();
 const question='Pierre Dupont : selon la HAS, quelle place occupe l’activité physique dans la lombalgie commune ?';
 const answer=await ask(question);assert.equal(answer.status,'answer',JSON.stringify(answer));assert.equal(answer.meta.grounding,'supported');assert.equal(answer.cards_used[0].source_type,'has');assert.equal(answer.cards_used[0].url,first.url);assert.equal(answer.cards_used[0].date,first.publicationDate);assert.equal(answer.cards_used[0].retrieved_at,first.verifiedAt);assert.equal(answer.cards_used[0].review_due,first.reviewDue);assert(answer.scope_note.includes('extraits documentaires locaux'));assert(!answer.scope_note.includes('Extrait Ameli'));
 bad=true;assert.equal((await ask(question)).status,'abstain');bad=false;
 requests=[];assert.equal((await ask('HAS : syndrome fictif Zeflorium ?')).status,'abstain');assert(!requests.some(url=>url.includes('has-sante.fr')));
 console.log(JSON.stringify({ok:true,library:ctx.MACA_HAS_LIBRARY.version,documents:docs.length,strictDomains:true,blockedHasFallback:true,expiry:true,groundingRejection:true,unsupportedAbstention:true}));
 if(process.argv.includes('--model')){
  assert(process.env.OPENAI_API_KEY,'OPENAI_API_KEY required for real model preflight');
  real=true;
  const live=await ask('Selon la HAS, quelle place occupe l’activité physique dans la lombalgie commune ?', {...env,OPENAI_API_KEY:process.env.OPENAI_API_KEY});
  assert.equal(live.status,'answer',JSON.stringify(live));assert.equal(live.meta.grounding,'supported');assert(live.cards_used.every(c=>c.id===first.id&&c.source_type==='has'&&c.cached&&c.date));
  const unknown=await ask('Selon la HAS, quel est le traitement médicamenteux du syndrome fictif Zeflorium ?', {...env,OPENAI_API_KEY:process.env.OPENAI_API_KEY});
  assert.equal(unknown.status,'abstain');assert(!unknown.answer);
  console.log(JSON.stringify({realModel:true,source:first.id,grounding:live.meta.grounding,outsideLibrary:unknown.status}));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
