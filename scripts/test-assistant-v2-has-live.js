'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {webcrypto}=require('crypto');
const {evidenceValid,verdictsValid}=require('../assistant-v2/grounding-contract');
const workerCode=fs.readFileSync('assistant-v2/cloudflare-worker-public.js','utf8').replace(/^import .*;\n/gm,'').replace('export default {','globalThis.worker = {');
const ctx={console,AbortController,setTimeout,clearTimeout,Response,Request,URL,TextEncoder,TextDecoder,crypto:webcrypto,MACA_GROUNDING_CONTRACT:{evidenceValid,verdictsValid}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('assistant-v2/has-library.js','utf8'),ctx);
vm.runInContext(workerCode,ctx);
const docs=ctx.hasLiveTopics('Pierre Dupont, maladie rénale chronique');
const doc=docs[0],url='https://www.has-sante.fr'+doc.path;
const proof='Exemple synthétique de contenu documentaire, uniquement pour le test technique.';
const padding=' Le contenu fictif ne constitue pas un conseil médical. Il sert exclusivement à vérifier le fonctionnement du parseur et le respect du périmètre documentaire.';
const makeHtml=(extra='',date='Mis en ligne le 20 sept. 2023')=>'<main><h1>'+doc.title+'</h1><p>Guide du parcours de soins - '+date+'</p><p>'+proof+padding+'</p><p>'+extra+'</p></main>';
const html=s=>new Response(s,{headers:{'content-type':'text/html'}});
let requests=[],mode='ok';
ctx.fetch=async(u,o={})=>{
 requests.push(u);
 assert(!u.includes('Pierre')&&!u.includes('Dupont'));
 if(u===url){
  if(mode==='blocked')return new Response('',{status:403});
  if(mode==='redirect')return new Response('',{status:302,headers:{location:'https://evil.test/article'}});
  if(mode==='withdrawn')return html(makeHtml('Document retiré'));
  if(mode==='undated')return html(makeHtml('',''));
  return html(makeHtml());
 }
 if(u.includes('latest.json'))return Response.json({version:'a'.repeat(64)});
 if(u.endsWith('corpus.json'))return Response.json({fingerprint:'a'.repeat(64),cardCount:1,cards:[{id:'maca',title:'Maca',content:{answer:'Information MACA.'}}]});
 if(u.endsWith('embeddings.index.json'))return Response.json({corpusFingerprint:'a'.repeat(64),cardCount:1,model:'test',dimensions:2,vectors:[{id:'maca',vector:[0,1]}]});
 if(u.endsWith('/embeddings'))return Response.json({data:[{embedding:[1,0]}]});
 if(u.endsWith('/responses')){
  const b=JSON.parse(o.body),isVerify=b.text.format.name==='maca_grounding';
  const id='has-live-'+doc.id;
  const v=isVerify?{verdicts:[{block_index:0,supported:true,unsupported_claims:[]}]}:{status:'answer',coverage:'sufficient',category:null,personalized_request:false,scope_note:'',reason:'',blocks:[{text:proof,card_ids:[id],evidence:[{card_id:id,quote:proof}]}]};
  return Response.json({output_text:JSON.stringify(v)});
 }
 throw Error('Unexpected request '+u);
};
(async()=>{
 assert.equal(docs.length,1);assert.equal(doc.id,'p_3288950');
 assert.equal(ctx.hasLiveTopics('syndrome fictif Zeflorium').length,0);
 assert.equal(ctx.hasLiveTopics('diabète de type 1').length,0);
 assert.equal(ctx.institutionTopic('ansm','Pierre Dupont méthotrexate'),'méthotrexate');
 for(const bad of ['https://has-sante.fr.evil.test'+doc.path,'http://www.has-sante.fr'+doc.path,'https://www.has-sante.fr/jcms/c_9999999/fr/test',url+'?private=1','https://has-sante.fr@evil.test'+doc.path])assert.equal(ctx.hasLiveUrl(doc,bad),null);
 const env={OPENAI_API_KEY:'test',RATE_LIMIT_SALT:'test',RATE_LIMITER:{limit:async()=>({success:true})}};
 const ask=async (question,e=env)=>(await ctx.worker.fetch(new Request('https://worker.test/',{method:'POST',headers:{Origin:'https://macasante.fr','Content-Type':'application/json'},body:JSON.stringify({question})}),e)).json();
 const answer=await ask('Pierre Dupont : selon la HAS, maladie rénale chronique ?');
 assert.equal(answer.status,'answer',JSON.stringify(answer));assert.equal(answer.cards_used[0].url,url);assert.equal(answer.cards_used[0].cached,false);assert.equal(answer.meta.grounding,'supported');assert(answer.cards_used[0].retrieved_at&&answer.cards_used[0].date);
 for(const m of ['blocked','redirect','withdrawn','undated']){mode=m;assert.equal((await ctx.getHasLiveCards(docs,Date.now()+25000)).length,0,m);}
 assert(!requests.some(u=>u.includes('evil.test')));
 console.log(JSON.stringify({ok:true,liveMock:true,privateTextNotSent:true,redirectRejection:true,withdrawnAndUndatedRejected:true,blockedAbstention:true}));
 const mockedFetch=ctx.fetch;
 if(process.argv.includes('--live')){
  const attempts=[];ctx.fetch=async(u,o)=>{try{const r=await fetch(u,o);attempts.push({url:u,status:r.status});return r;}catch(e){attempts.push({url:u,error:e.name});throw e;}};
  for(const q of ['lombalgie','diabète de type 2','maladie rénale chronique']){
   const cards=await ctx.getHasLiveCards(ctx.hasLiveTopics(q),Date.now()+25000);
   assert(cards.length,'HAS direct access/parsing failed '+q+' '+JSON.stringify(attempts));
   assert(cards.every(c=>!c.metadata.cached&&c.metadata.publishedAt&&c.metadata.retrievedAt));
   console.log(JSON.stringify({live:'has',topic:q,urls:cards.map(c=>c.url)}));
  }
 }
 if(process.argv.includes('--model')){
  assert(process.env.OPENAI_API_KEY,'OPENAI_API_KEY required');
  ctx.fetch=async (u,o={})=>u.startsWith('https://www.has-sante.fr/')||u.startsWith('https://has-sante.fr/')||u.endsWith('/responses')?fetch(u,o):mockedFetch(u,o);
  const a=await ask('Selon la HAS, à quoi sert le guide du parcours de soins de la maladie rénale chronique de l’adulte ?', {...env,OPENAI_API_KEY:process.env.OPENAI_API_KEY});
  assert.equal(a.status,'answer',JSON.stringify(a));assert.equal(a.meta.grounding,'supported');
  assert(a.cards_used.length&&a.cards_used.every(c=>c.id==='has-live-p_3288950'&&c.source_type==='has'&&c.cached===false&&c.date&&c.retrieved_at));
  console.log(JSON.stringify({realModelHasLive:true,source:a.cards_used[0].url,grounding:a.meta.grounding}));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
