'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {webcrypto}=require('crypto');
const {evidenceValid,verdictsValid}=require('../assistant-v2/grounding-contract');
const workerCode=fs.readFileSync('assistant-v2/cloudflare-worker-public.js','utf8').replace(/^import .*;\n/gm,'').replace('export default {','globalThis.worker = {');
const ctx={console,AbortController,setTimeout,clearTimeout,Response,Request,URL,TextEncoder,TextDecoder,crypto:webcrypto,MACA_GROUNDING_CONTRACT:{evidenceValid,verdictsValid}};
vm.createContext(ctx);vm.runInContext(workerCode,ctx);
const docs=ctx.sfpTopics('Pierre Dupont, vitamine D chez les enfants'),doc=docs[0],url='https://www.sfpediatrie.com'+doc.path;
const proof='Contenu fictif exclusivement destiné à vérifier la chaîne de preuve documentaire.';
const padding=' Le contenu fictif ne constitue pas un conseil médical. Il sert exclusivement à vérifier le fonctionnement du parseur et le respect du périmètre documentaire.';
const makeHtml=(extra='',date=doc.dateText)=>'<main><h1>'+doc.title+'</h1><p>'+date+'</p><p>'+doc.marker+' '+proof+' '+doc.required+padding+'</p><p>'+extra+'</p></main>';
let mode='ok',requests=[];
const html=s=>new Response(s,{headers:{'content-type':'text/html'}});
ctx.fetch=async(u,o={})=>{
 requests.push(u);assert(!u.includes('Pierre')&&!u.includes('Dupont'));
 if(u===url){
  if(mode==='blocked')return new Response('',{status:403});
  if(mode==='redirect')return new Response('',{status:302,headers:{location:'https://evil.test/article'}});
  if(mode==='withdrawn')return html(makeHtml('Document retiré'));
  if(mode==='undated')return html(makeHtml('',''));
  if(mode==='future')return html(makeHtml('','Mis à jour le 01 janvier 2099'));
  return html(makeHtml());
 }
 if(u.includes('latest.json'))return Response.json({version:'a'.repeat(64)});
 if(u.endsWith('corpus.json'))return Response.json({fingerprint:'a'.repeat(64),cardCount:1,cards:[{id:'maca',title:'Maca',content:{answer:'Information MACA.'}}]});
 if(u.endsWith('embeddings.index.json'))return Response.json({corpusFingerprint:'a'.repeat(64),cardCount:1,model:'test',dimensions:2,vectors:[{id:'maca',vector:[0,1]}]});
 if(u.endsWith('/embeddings'))return Response.json({data:[{embedding:[1,0]}]});
 if(u.endsWith('/responses')){
  const b=JSON.parse(o.body),isVerify=b.text.format.name==='maca_grounding',id='sfp-'+doc.id;
  const v=isVerify?{verdicts:[{block_index:0,supported:true,unsupported_claims:[]}]}:{status:'answer',coverage:'sufficient',category:null,personalized_request:false,scope_note:'',reason:'',blocks:[{text:proof,card_ids:[id],evidence:[{card_id:id,quote:proof}]}]};
  return Response.json({output_text:JSON.stringify(v)});
 }
 throw Error('Unexpected request '+u);
};
(async()=>{
 assert.equal(docs.length,1);assert.equal(doc.id,'vitamine-d');assert.equal(ctx.sfpTopics('syndrome fictif Zeflorium').length,0);
 for(const bad of ['https://sfpediatrie.com.evil.test'+doc.path,'http://www.sfpediatrie.com'+doc.path,'https://www.sfpediatrie.com/ressource/not-approved',url+'?private=1','https://sfpediatrie.com@evil.test'+doc.path])assert.equal(ctx.sfpUrl(doc,bad),null);
 const env={OPENAI_API_KEY:'test',RATE_LIMIT_SALT:'test',RATE_LIMITER:{limit:async()=>({success:true})}};
 const ask=async (question,e=env)=>(await ctx.worker.fetch(new Request('https://worker.test/',{method:'POST',headers:{Origin:'https://macasante.fr','Content-Type':'application/json'},body:JSON.stringify({question})}),e)).json();
 for(const q of ['Pierre Dupont : selon la SFP, quels sont les risques des compléments alimentaires de vitamine D chez les enfants ?','Quels sont les risques des compléments de vitamine D chez les enfants ?']){
  const a=await ask(q);assert.equal(a.status,'answer',JSON.stringify(a));assert.equal(a.meta.grounding,'supported');assert(a.cards_used.every(c=>c.source_type==='sfp'&&c.url===url&&c.cached===false&&c.date&&c.retrieved_at));
 }
 for(const m of ['blocked','redirect','withdrawn','undated','future']){mode=m;assert.equal((await ctx.getSfpCards(docs,Date.now()+25000)).length,0,m);}
 assert(!requests.some(u=>u.includes('evil.test')));
 assert.equal((await ask('Selon SFP, syndrome fictif Zeflorium ?')).status,'abstain');
 console.log(JSON.stringify({ok:true,sfpMock:true,automaticFallback:true,privateTextNotSent:true,redirectRejection:true,withdrawnUndatedFutureRejected:true}));
 const mockedFetch=ctx.fetch;
 if(process.argv.includes('--live')){
  const attempts=[];ctx.fetch=async(u,o)=>{try{const r=await fetch(u,o);attempts.push({url:u,status:r.status});return r;}catch(e){attempts.push({url:u,error:e.name});throw e;}};
  const all=vm.runInContext('SFP_INDEX',ctx);
  for(let i=0;i<all.length;i+=2){
    const group=all.slice(i,i+2),cards=await ctx.getSfpCards(group,Date.now()+25000);
    assert.equal(cards.length,group.length,'SFP direct access/parsing failed '+JSON.stringify(group.map(x=>x.id))+' '+JSON.stringify(attempts.slice(-4)));
    assert(cards.every(c=>!c.metadata.cached&&c.metadata.publishedAt&&c.metadata.retrievedAt));
    console.log(JSON.stringify({live:'sfp',sources:cards.map(c=>({id:c.id,url:c.url,date:c.metadata.publishedAt}))}));
  }
 }
 if(process.argv.includes('--model')){
  assert(process.env.OPENAI_API_KEY,'OPENAI_API_KEY required');
  ctx.fetch=async (u,o={})=>u.startsWith('https://www.sfpediatrie.com/')||u.startsWith('https://sfpediatrie.com/')||u.endsWith('/responses')?fetch(u,o):mockedFetch(u,o);
  const a=await ask('Selon la SFP, quels sont les risques des compléments alimentaires de vitamine D chez les enfants ?', {...env,OPENAI_API_KEY:process.env.OPENAI_API_KEY});
  assert.equal(a.status,'answer',JSON.stringify(a));assert.equal(a.meta.grounding,'supported');assert(a.cards_used.length&&a.cards_used.every(c=>c.id==='sfp-vitamine-d'&&c.source_type==='sfp'&&c.cached===false&&c.date&&c.retrieved_at));
  console.log(JSON.stringify({realModelSfp:true,source:a.cards_used[0].url,grounding:a.meta.grounding}));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
